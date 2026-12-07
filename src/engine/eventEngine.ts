import { ALL_EVENTS, getEventById } from '../data/events/eventsRegistry';
import { EventEffects, GameEvent, GameState } from '../types/game';
import { calculateDhondtSeats } from './dhondt';
import { applyVoteDelta, clamp, shiftIdeologyVector } from './ideologyMath';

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

  if (effects.cpDelta) {
    const gained = Math.max(0, effects.cpDelta);
    next.politicalCapital = Math.max(0, next.politicalCapital + effects.cpDelta);
    next.stats = {
      ...next.stats,
      totalCpEarned: next.stats.totalCpEarned + gained,
    };
  }
  if (effects.cohesionDelta) {
    next.cohesion = clamp(next.cohesion + effects.cohesionDelta, 0, 100);
  }
  if (effects.alertDelta) {
    next.alert = clamp(next.alert + effects.alertDelta, 0, 100);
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

  if (effects.voteDelta) {
    if (next.act === 1) {
      next.parties = applyVoteDelta(
        next.parties,
        next.playerPartyId,
        effects.voteDelta,
        0.05,
        next.cordonSanitaireActive
      );
      next.regions = next.regions.map((r) => ({
        ...r,
        playerSupport: clamp(
          r.playerSupport + (effects.voteDelta ?? 0) * (r.isCapital ? 1.15 : 0.95),
          0,
          95
        ),
      }));
    } else {
      // Act II: distribute global influence boost across active blocs
      const delta = effects.voteDelta;
      next.worldBlocs = next.worldBlocs.map((b) =>
        b.isHQ
          ? b
          : {
              ...b,
              playerInfluence: clamp(b.playerInfluence + delta * 1.1, 0, 100),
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

  next.logs = [
    {
      id: `log_${next.day}_${Math.random().toString(36).slice(2, 7)}`,
      day: next.day,
      act: next.act,
      title: eventTitle,
      detail: `Decisión: ${optionLabel}`,
      kind: 'event' as const,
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
