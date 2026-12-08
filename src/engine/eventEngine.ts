import { ALL_EVENTS, getEventById } from '../data/events/eventsRegistry';
import { EventEffects, GameEvent, GameState } from '../types/game';
import { calculateDhondtSeats } from './dhondt';
import {
  applyVoteDelta,
  clamp,
  evaluateIdeologyShiftImpact,
  shiftIdeologyVector,
} from './ideologyMath';

export function pickEligibleEvent(state: GameState): GameEvent | null {
  // Priority to chained events
  if (state.queuedChainEventIds.length > 0) {
    const [nextId] = state.queuedChainEventIds;
    const chained = getEventById(nextId);
    if (chained) return chained;
  }

  const player = state.parties.find((p) => p.id === state.playerPartyId);
  const playerVote =
    state.act === 1
      ? player?.voteShare ?? 0
      : calculateGlobalInfluence(state);

  const candidates = ALL_EVENTS.filter((ev) => {
    if (ev.minAct > state.act) return false;
    if (ev.maxAct && ev.maxAct < state.act) return false;
    if (ev.countries && !ev.countries.includes(state.countryId)) return false;
    if (ev.unique && state.usedUniqueEvents.includes(ev.id)) return false;

    const lastDay = state.eventCooldowns[ev.id];
    if (lastDay !== undefined && state.day - lastDay < ev.cooldownDays) {
      return false;
    }

    const cond = ev.triggerConditions;
    if (cond) {
      if (cond.minVote !== undefined && playerVote < cond.minVote) return false;
      if (cond.maxVote !== undefined && playerVote > cond.maxVote) return false;
      if (cond.minAlert !== undefined && state.alert < cond.minAlert) return false;
      if (cond.minSuspicion !== undefined && state.suspicion < cond.minSuspicion) return false;
      if (cond.maxCohesion !== undefined && state.cohesion > cond.maxCohesion) return false;
      if (cond.onlyClandestine && !state.clandestine.active) return false;
      if (
        cond.requiresTech &&
        !cond.requiresTech.every((id) => state.unlockedTechIds.includes(id))
      ) {
        return false;
      }
      if (
        cond.excludesTech &&
        cond.excludesTech.some((id) => state.unlockedTechIds.includes(id))
      ) {
        return false;
      }
    }
    return true;
  });

  if (candidates.length === 0) return null;

  const totalWeight = candidates.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * totalWeight;
  for (const ev of candidates) {
    r -= ev.weight;
    if (r <= 0) return ev;
  }
  return candidates[0];
}

export function applyEventEffects(
  state: GameState,
  effects: EventEffects,
  eventTitle: string,
  optionLabel: string
): GameState {
  let next: GameState = { ...state };
  const playerBefore = next.parties.find((p) => p.id === next.playerPartyId);

  // Evaluate ideological coherence BEFORE mutating vector
  const coherenceImpact =
    playerBefore && effects.ideologyShift
      ? evaluateIdeologyShiftImpact(playerBefore.ideology, effects.ideologyShift)
      : null;

  if (effects.cpDelta) {
    const gained = Math.max(0, effects.cpDelta);
    next.politicalCapital = Math.max(0, next.politicalCapital + effects.cpDelta);
    next.stats = {
      ...next.stats,
      totalCpEarned: next.stats.totalCpEarned + gained,
    };
  }

  const totalCohesionDelta =
    (effects.cohesionDelta ?? 0) + (coherenceImpact?.cohesionDelta ?? 0);
  if (totalCohesionDelta !== 0) {
    next.cohesion = clamp(next.cohesion + totalCohesionDelta, 0, 100);
  }

  const totalAlertDelta =
    (effects.alertDelta ?? 0) + (coherenceImpact?.alertDelta ?? 0);
  if (totalAlertDelta !== 0) {
    next.alert = clamp(next.alert + totalAlertDelta, 0, 100);
  }

  if (effects.suspicionDelta) {
    next.suspicion = clamp(next.suspicion + effects.suspicionDelta, 0, 100);
  }
  if (effects.globalCureDelta && next.act === 2) {
    next.globalCureProgress = clamp(
      next.globalCureProgress + effects.globalCureDelta,
      0,
      100
    );
  }
  if (effects.hqStabilityDelta && next.act === 2) {
    next.hqStability = clamp(next.hqStability + effects.hqStabilityDelta, 0, 100);
  }
  if (effects.ideologyShift) {
    next.parties = next.parties.map((p) =>
      p.id === next.playerPartyId
        ? { ...p, ideology: shiftIdeologyVector(p.ideology, effects.ideologyShift) }
        : p
    );
  }

  // Combine raw vote delta + coherence impact + institutional backlash
  let rawVoteDelta = effects.voteDelta ?? 0;
  if (rawVoteDelta > 0 && state.cohesion < 35) {
    // Fractured apparatus dilutes campaign gains
    rawVoteDelta *= 0.65;
  }
  if (state.alert >= 65 && (effects.alertDelta ?? 0) > 4 && rawVoteDelta > 0) {
    // High institutional alert scares off moderate swing voters
    rawVoteDelta -= 0.55;
  }
  if (coherenceImpact && coherenceImpact.voteDelta !== 0) {
    rawVoteDelta += coherenceImpact.voteDelta;
  }

  if (Math.abs(rawVoteDelta) > 0.01) {
    if (next.act === 1) {
      next.parties = applyVoteDelta(
        next.parties,
        next.playerPartyId,
        rawVoteDelta,
        0.04,
        next.cordonSanitaireActive
      );
      next.regions = next.regions.map((r) => ({
        ...r,
        playerSupport: clamp(
          r.playerSupport + rawVoteDelta * (r.isCapital ? 1.1 : 0.9),
          0.5,
          72
        ),
      }));
    } else {
      next.worldBlocs = next.worldBlocs.map((b) =>
        b.isHQ
          ? b
          : {
              ...b,
              playerInfluence: clamp(b.playerInfluence + rawVoteDelta * 1.1, 0, 100),
            }
      );
    }
  }

  if (effects.regionalLawfareDays && next.act === 1) {
    const topRegion = [...next.regions].sort(
      (a, b) => b.playerSupport - a.playerSupport
    )[0];
    if (topRegion) {
      next.regions = next.regions.map((r) =>
        r.id === topRegion.id
          ? { ...r, lawfareUntilDay: next.day + (effects.regionalLawfareDays ?? 20) }
          : r
      );
    }
  }

  if (effects.unlockTechId && !next.unlockedTechIds.includes(effects.unlockTechId)) {
    next.unlockedTechIds = [...next.unlockedTechIds, effects.unlockTechId];
  }

  if (effects.chainEventId) {
    next.queuedChainEventIds = [...next.queuedChainEventIds, effects.chainEventId];
  }

  next.seatAllocation = calculateDhondtSeats(
    next.parties,
    next.regions,
    next.playerPartyId,
    next.electoralThreshold
  );

  let extraNote = '';
  if (coherenceImpact?.verdict === 'contradiction') {
    extraNote = ` · Bandazo en ${coherenceImpact.contradictionAxes.join('/')}: bases descontentas (${coherenceImpact.cohesionDelta}% Cohesión, ${coherenceImpact.voteDelta}% voto).`;
    next.newsTicker = [
      {
        id: `news_flipflop_${next.day}_${Math.random().toString(36).slice(2, 5)}`,
        day: next.day,
        text: `Crisis de coherencia: el giro contradictorio en ${coherenceImpact.contradictionAxes.join('/')} resta apoyo al partido`,
        severity: 'warning' as const,
      },
      ...next.newsTicker,
    ].slice(0, 14);
  } else if (coherenceImpact?.verdict === 'coherent') {
    extraNote = ' · Coherencia programática (+0.45% voto, +3% Cohesión).';
  } else if (coherenceImpact?.verdict === 'radical') {
    extraNote = ' · Radicalización extrema (+Alerta, fuga de votante moderado).';
  }

  next.logs = [
    {
      id: `log_${next.day}_${Math.random().toString(36).slice(2, 7)}`,
      day: next.day,
      act: next.act,
      title: eventTitle,
      detail: `Decisión: ${optionLabel}${extraNote}`,
      kind: coherenceImpact?.verdict === 'contradiction' ? ('crisis' as const) : ('event' as const),
    },
    ...next.logs,
  ].slice(0, 80);

  return next;
}

export function calculateGlobalInfluence(state: GameState): number {
  const totalWeight =
    state.worldBlocs.reduce((sum, b) => sum + b.populationWeight, 0) || 100;
  const controlledSum = state.worldBlocs.reduce(
    (sum, b) => sum + (b.playerInfluence / 100) * b.populationWeight,
    0
  );
  return Number(((controlledSum / totalWeight) * 100).toFixed(1));
}
