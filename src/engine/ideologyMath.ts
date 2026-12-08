import { IdeologyVector, PoliticalParty } from '../types/game';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getFullIdeologyVector(v: IdeologyVector): Required<IdeologyVector> {
  return {
    economic: v.economic ?? 0,
    social: v.social ?? 0,
    sovereignty: v.sovereignty ?? 0,
    ecology: v.ecology ?? Math.round(-(v.social ?? 0) * 0.45 - (v.economic ?? 0) * 0.2),
    institutional: v.institutional ?? Math.round((v.economic ?? 0) * 0.25 - (v.sovereignty ?? 0) * 0.2),
    technology: v.technology ?? Math.round(-(v.social ?? 0) * 0.35),
  };
}

export function weightedIdeologyDistance(a: IdeologyVector, b: IdeologyVector): number {
  const fa = getFullIdeologyVector(a);
  const fb = getFullIdeologyVector(b);
  const de = (fa.economic - fb.economic) * 1.1;
  const ds = (fa.social - fb.social) * 0.95;
  const dv = (fa.sovereignty - fb.sovereignty) * 0.9;
  const dec = (fa.ecology - fb.ecology) * 0.65;
  const di = (fa.institutional - fb.institutional) * 0.65;
  const dt = (fa.technology - fb.technology) * 0.55;
  return Math.sqrt(de * de + ds * ds + dv * dv + dec * dec + di * di + dt * dt);
}

export function shiftIdeologyVector(
  current: IdeologyVector,
  shift?: Partial<IdeologyVector>
): IdeologyVector {
  if (!shift) return current;
  return {
    economic: clamp((current.economic ?? 0) + (shift.economic ?? 0), -100, 100),
    social: clamp((current.social ?? 0) + (shift.social ?? 0), -100, 100),
    sovereignty: clamp((current.sovereignty ?? 0) + (shift.sovereignty ?? 0), -100, 100),
    ecology: clamp((current.ecology ?? 0) + (shift.ecology ?? 0), -100, 100),
    institutional: clamp((current.institutional ?? 0) + (shift.institutional ?? 0), -100, 100),
    technology: clamp((current.technology ?? 0) + (shift.technology ?? 0), -100, 100),
  };
}

export interface IdeologyCoherenceImpact {
  verdict: 'coherent' | 'contradiction' | 'radical' | 'neutral';
  cohesionDelta: number;
  voteDelta: number;
  alertDelta: number;
  contradictionAxes: string[];
}

const AXIS_NAMES_ES: Record<keyof IdeologyVector, string> = {
  economic: 'Economía',
  social: 'Social',
  sovereignty: 'Soberanía',
  ecology: 'Ecología',
  institutional: 'Institucional',
  technology: 'Tecnología',
};

/**
 * Evalúa si un giro ideológico refuerza la línea del partido o supone un bandazo contradictorio
 * que castigan las bases y votantes indecisos.
 */
export function evaluateIdeologyShiftImpact(
  current: IdeologyVector,
  shift?: Partial<IdeologyVector>
): IdeologyCoherenceImpact {
  if (!shift) {
    return {
      verdict: 'neutral',
      cohesionDelta: 0,
      voteDelta: 0,
      alertDelta: 0,
      contradictionAxes: [],
    };
  }

  const full = getFullIdeologyVector(current);
  let contradictionMag = 0;
  let alignmentMag = 0;
  let radicalAxes = 0;
  const contradictionAxes: string[] = [];

  (Object.keys(shift) as Array<keyof IdeologyVector>).forEach((axis) => {
    const delta = shift[axis] ?? 0;
    if (delta === 0) return;
    const cur = full[axis] ?? 0;
    const next = clamp(cur + delta, -100, 100);

    if (Math.abs(cur) >= 20 && cur * delta < 0) {
      const severity = Math.min(2.2, (Math.abs(cur) / 40) * (Math.abs(delta) / 10));
      contradictionMag += severity;
      contradictionAxes.push(AXIS_NAMES_ES[axis]);
    } else if (Math.abs(cur) >= 22 && cur * delta > 0) {
      alignmentMag += Math.min(1.5, Math.abs(delta) / 12);
    }

    if (Math.abs(next) >= 78 && Math.abs(delta) > 0 && cur * delta > 0) {
      radicalAxes += 1;
    }
  });

  if (contradictionMag >= 0.65) {
    return {
      verdict: 'contradiction',
      cohesionDelta: -Math.round(clamp(5 + contradictionMag * 3.8, 6, 15)),
      voteDelta: Number((-clamp(0.7 + contradictionMag * 0.52, 0.8, 2.1)).toFixed(2)),
      alertDelta: Math.round(clamp(contradictionMag * 2, 2, 6)),
      contradictionAxes,
    };
  }

  if (radicalAxes > 0 && contradictionMag === 0) {
    return {
      verdict: 'radical',
      cohesionDelta: 3,
      voteDelta: -0.35,
      alertDelta: 4 + radicalAxes,
      contradictionAxes: [],
    };
  }

  if (alignmentMag >= 0.7) {
    return {
      verdict: 'coherent',
      cohesionDelta: 3,
      voteDelta: 0.45,
      alertDelta: 0,
      contradictionAxes: [],
    };
  }

  return {
    verdict: 'neutral',
    cohesionDelta: 0,
    voteDelta: 0,
    alertDelta: 0,
    contradictionAxes: [],
  };
}

export function normalizePartyVotes(parties: PoliticalParty[]): PoliticalParty[] {
  const total = parties.reduce((acc, p) => acc + Math.max(0, p.voteShare), 0);
  if (total <= 0) return parties;
  return parties.map((p) => ({
    ...p,
    voteShare: Number(((Math.max(0, p.voteShare) / total) * 100).toFixed(2)),
  }));
}

export function applyVoteDelta(
  parties: PoliticalParty[],
  playerPartyId: string,
  delta: number,
  floorPenetrationBonus = 0,
  cordonSanitaire = false
): PoliticalParty[] {
  const player = parties.find((p) => p.id === playerPartyId);
  if (!player) return parties;

  const updated = parties.map((p) => ({ ...p }));
  const playerTarget = updated.find((p) => p.id === playerPartyId);
  if (!playerTarget) return parties;

  if (delta >= 0) {
    const rivals = updated.filter((p) => p.id !== playerPartyId && !p.isBanned);
    // Capped floor penetration (max 45%) so tech investments unlock late-game majorities while rivals stay strong
    const cappedPen = Math.min(0.45, Math.max(0, floorPenetrationBonus));

    const weights = rivals.map((r) => {
      const dist = r.isAbstention
        ? 58
        : weightedIdeologyDistance(player.ideology, r.ideology);
      const retentionMult = r.isAbstention
        ? 0.65
        : (1 - cappedPen) * (cordonSanitaire ? 1.18 : 1.0);
      const effectiveFloor = r.isAbstention
        ? Math.max(2.0, r.loyaltyFloor * 0.6)
        : Math.max(1.2, r.loyaltyFloor * retentionMult);
      const available = Math.max(0, r.voteShare - effectiveFloor);
      // Opposite-pole parties are dramatically harder to drain
      const affinity = 1 / (22 + Math.pow(dist, 1.24));
      return { id: r.id, available, weight: available * affinity };
    });

    const totalWeight = weights.reduce((acc, w) => acc + w.weight, 0);
    if (totalWeight <= 0.0001) return parties;

    let actualGain = 0;
    for (const r of updated) {
      if (r.id === playerPartyId) continue;
      const item = weights.find((w) => w.id === r.id);
      if (!item || item.weight <= 0) continue;
      const take = Math.min(item.available, delta * (item.weight / totalWeight));
      r.voteShare = Math.max(0, r.voteShare - take);
      actualGain += take;
    }
    playerTarget.voteShare = clamp(playerTarget.voteShare + actualGain, 0.5, 62);
  } else {
    const loss = Math.min(playerTarget.voteShare - 0.5, Math.abs(delta));
    if (loss <= 0) return parties;
    playerTarget.voteShare = Math.max(0.5, playerTarget.voteShare - loss);

    const abstention = updated.find((p) => p.isAbstention);
    const activeRivals = updated
      .filter((p) => p.id !== playerPartyId && !p.isBanned && !p.isAbstention)
      .sort(
        (a, b) =>
          weightedIdeologyDistance(a.ideology, player.ideology) -
          weightedIdeologyDistance(b.ideology, player.ideology)
      );

    const topRival = [...activeRivals].sort((a, b) => b.voteShare - a.voteShare)[0];
    const closestRival = activeRivals[0];

    if (closestRival && topRival) {
      closestRival.voteShare += loss * 0.45;
      topRival.voteShare += loss * 0.25;
      if (abstention) {
        abstention.voteShare += loss * 0.3;
      } else {
        closestRival.voteShare += loss * 0.3;
      }
    } else if (abstention) {
      abstention.voteShare += loss;
    }
  }

  return normalizePartyVotes(updated);
}

/**
 * Permite a los partidos de la oposición ejecutar campañas activas de recuperación de voto
 * tomando voto del jugador y de la abstención/partidos menores.
 */
export function transferVotesToRivals(
  parties: PoliticalParty[],
  playerPartyId: string,
  rivalBoosts: Array<{ partyId: string; gain: number }>,
  fromAbstentionShare = 0.28
): PoliticalParty[] {
  const updated = parties.map((p) => ({ ...p }));
  const playerTarget = updated.find((p) => p.id === playerPartyId);
  const abstention = updated.find((p) => p.isAbstention);
  if (!playerTarget) return parties;

  for (const boost of rivalBoosts) {
    const rival = updated.find((p) => p.id === boost.partyId && !p.isBanned && !p.isAbstention);
    if (!rival || boost.gain <= 0) continue;

    let pulled = 0;
    const desiredFromAbst = abstention ? boost.gain * fromAbstentionShare : 0;
    if (abstention && abstention.voteShare > 3.5) {
      const takeAbst = Math.min(desiredFromAbst, abstention.voteShare - 3.5);
      abstention.voteShare -= takeAbst;
      pulled += takeAbst;
    }

    const desiredFromPlayer = boost.gain - pulled;
    if (playerTarget.voteShare > 1.2) {
      const takePlayer = Math.min(desiredFromPlayer, playerTarget.voteShare - 1.2);
      playerTarget.voteShare -= takePlayer;
      pulled += takePlayer;
    }

    rival.voteShare += pulled;
  }

  return normalizePartyVotes(updated);
}
