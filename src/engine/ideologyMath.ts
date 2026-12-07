import { IdeologyVector, PoliticalParty } from '../types/game';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getFullIdeologyVector(v: IdeologyVector): Required<IdeologyVector> {
  return {
    economic: v.economic ?? 0,
    social: v.social ?? 0,
    sovereignty: v.sovereignty ?? 0,
    ecology: v.ecology ?? Math.round((-(v.social ?? 0) * 0.45 - (v.economic ?? 0) * 0.2)),
    institutional: v.institutional ?? Math.round(((v.economic ?? 0) * 0.25 - (v.sovereignty ?? 0) * 0.2)),
    technology: v.technology ?? Math.round((-(v.social ?? 0) * 0.35)),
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
    const weights = rivals.map((r) => {
      const dist = r.isAbstention
        ? 65
        : weightedIdeologyDistance(player.ideology, r.ideology);
      const effectiveFloor = Math.max(
        0.5,
        r.loyaltyFloor * (1 - Math.min(0.65, floorPenetrationBonus)) * (cordonSanitaire && !r.isAbstention ? 1.2 : 1)
      );
      const available = Math.max(0, r.voteShare - effectiveFloor);
      const affinity = 1 / (25 + dist);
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
    playerTarget.voteShare = clamp(playerTarget.voteShare + actualGain, 0.5, 92);
  } else {
    const loss = Math.min(playerTarget.voteShare - 0.5, Math.abs(delta));
    playerTarget.voteShare = Math.max(0.5, playerTarget.voteShare - loss);
    const abstention = updated.find((p) => p.isAbstention);
    const recipients = updated.filter((p) => p.id !== playerPartyId && !p.isBanned);
    if (abstention) {
      abstention.voteShare += loss * 0.5;
      const others = recipients.filter((r) => !r.isAbstention);
      const perOther = others.length > 0 ? (loss * 0.5) / others.length : 0;
      for (const o of others) o.voteShare += perOther;
    } else if (recipients.length > 0) {
      const per = loss / recipients.length;
      for (const r of recipients) r.voteShare += per;
    }
  }

  return normalizePartyVotes(updated);
}
