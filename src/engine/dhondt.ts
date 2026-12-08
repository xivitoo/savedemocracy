import { PoliticalParty, Region, SeatAllocation } from '../types/game';
import { clamp } from './ideologyMath';

/**
 * Reparto proporcional D'Hondt por circunscripciones regionales con umbral electoral,
 * afinidades territoriales reales y suelos competitivos para la oposición.
 */
export function calculateDhondtSeats(
  parties: PoliticalParty[],
  regions: Region[],
  playerPartyId: string,
  electoralThreshold: number
): SeatAllocation[] {
  const activeParties = parties.filter((p) => !p.isAbstention && !p.isBanned);
  const validVoteTotal = activeParties.reduce((sum, p) => sum + p.voteShare, 0) || 1;
  const seatTotals: Record<string, number> = {};
  for (const p of activeParties) {
    seatTotals[p.id] = 0;
  }

  const playerParty = activeParties.find((p) => p.id === playerPartyId);
  const nationalPlayerShare = playerParty ? (playerParty.voteShare / validVoteTotal) * 100 : 0;

  for (const region of regions) {
    const regionVotes: Array<{ id: string; votes: number }> = [];
    // Couple regional vote realistically to national valid vote + local campaign support
    const blendedRegional = nationalPlayerShare * 0.78 + region.playerSupport * 0.22;
    const regionalMax = Math.min(64, nationalPlayerShare * 1.32 + 5);
    const regionalPlayerShare = clamp(blendedRegional, 0.5, regionalMax);
    const remainingPool = Math.max(18, 100 - regionalPlayerShare);

    // Compute regional ideological affinity multipliers for rival parties so major & regional blocs stay competitive
    const rivalRawWeights: Array<{ party: PoliticalParty; weight: number }> = [];
    for (const p of activeParties) {
      if (p.id === playerPartyId) continue;

      const isCatalan = p.id === 'erc' || p.id === 'junts';
      const isBasque = p.id === 'pnv' || p.id === 'bildu';
      let geoBoost = 1;
      if (isCatalan) geoBoost = region.id === 'cataluna' ? 6.5 : 0.08;
      if (isBasque) geoBoost = region.id === 'pais_vasco' || region.id === 'navarra' ? 7.5 : 0.08;

      // Natural urban/economic/sovereignty regional stronghold modulation
      const urbBias =
        region.urbanization >= 0.78
          ? 1 + (-(p.ideology.social ?? 0) * 0.0018)
          : 1 + ((p.ideology.social ?? 0) * 0.0018) + ((p.ideology.sovereignty ?? 0) * 0.0012);
      const econBias =
        region.economicHealth >= 75
          ? 1 + ((p.ideology.economic ?? 0) * 0.0015)
          : 1 + (-(p.ideology.economic ?? 0) * 0.0015);

      const weight = Math.max(0.1, p.voteShare * geoBoost * clamp(urbBias * econBias, 0.72, 1.35));
      rivalRawWeights.push({ party: p, weight });
    }

    const totalRivalWeight = rivalRawWeights.reduce((s, r) => s + r.weight, 0) || 1;

    if (regionalPlayerShare >= electoralThreshold) {
      regionVotes.push({ id: playerPartyId, votes: regionalPlayerShare });
    }

    for (const item of rivalRawWeights) {
      const regionalPct = (item.weight / totalRivalWeight) * remainingPool;
      if (regionalPct >= electoralThreshold) {
        regionVotes.push({ id: item.party.id, votes: regionalPct });
      }
    }

    if (regionVotes.length === 0) continue;

    // D'Hondt quotient loop for region.seats
    const regionCountMap: Record<string, number> = {};
    for (let s = 0; s < region.seats; s++) {
      let bestId = regionVotes[0].id;
      let bestQuotient = -1;
      for (const rv of regionVotes) {
        const already = regionCountMap[rv.id] ?? 0;
        const q = rv.votes / (already + 1);
        if (q > bestQuotient) {
          bestQuotient = q;
          bestId = rv.id;
        }
      }
      regionCountMap[bestId] = (regionCountMap[bestId] ?? 0) + 1;
      seatTotals[bestId] = (seatTotals[bestId] ?? 0) + 1;
    }
  }

  return activeParties
    .map((p) => ({
      partyId: p.id,
      shortName: p.shortName,
      name: p.name,
      color: p.color,
      seats: seatTotals[p.id] ?? 0,
      voteShare: Number(p.voteShare.toFixed(1)),
      isPlayer: p.isPlayer,
    }))
    .sort((a, b) => b.seats - a.seats || b.voteShare - a.voteShare);
}
