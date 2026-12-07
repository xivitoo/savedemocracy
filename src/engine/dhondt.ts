import { PoliticalParty, Region, SeatAllocation } from '../types/game';

/**
 * Reparto proporcional D'Hondt por circunscripciones regionales con umbral electoral.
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
    const regionalPlayerShare = Math.min(
      85,
      Math.max(0.5, nationalPlayerShare * 0.55 + region.playerSupport * 0.45)
    );
    const remainingPool = Math.max(1, 100 - regionalPlayerShare);
    const rivalTotal =
      activeParties
        .filter((p) => p.id !== playerPartyId)
        .reduce((s, p) => s + p.voteShare, 0) || 1;

    for (const p of activeParties) {
      let regionalPct: number;
      if (p.id === playerPartyId) {
        regionalPct = regionalPlayerShare;
      } else {
        // Regional parties (e.g. ERC/Junts/PNV/Bildu in Spain) keep slight geographic concentration
        const isCatalan = p.id === 'erc' || p.id === 'junts';
        const isBasque = p.id === 'pnv' || p.id === 'bildu';
        let geoBoost = 1;
        if (isCatalan) geoBoost = region.id === 'cataluna' ? 6.5 : 0.08;
        if (isBasque) geoBoost = region.id === 'pais_vasco' || region.id === 'navarra' ? 7.5 : 0.08;
        regionalPct = (p.voteShare / rivalTotal) * remainingPool * geoBoost;
      }

      if (regionalPct >= electoralThreshold) {
        regionVotes.push({ id: p.id, votes: regionalPct });
      }
    }

    if (regionVotes.length === 0) continue;

    // D'Hondt quotient loop for region.seats
    for (let s = 0; s < region.seats; s++) {
      let bestId = regionVotes[0].id;
      let bestQuotient = -1;
      for (const rv of regionVotes) {
        const allocatedInRegion = regionVotes.reduce(
          (acc) => acc,
          0
        );
        void allocatedInRegion;
      }
      // Track per-region seat count cleanly
      const regionCountMap = regionSeatCache.get(region.id) ?? {};
      for (const rv of regionVotes) {
        const already = regionCountMap[rv.id] ?? 0;
        const q = rv.votes / (already + 1);
        if (q > bestQuotient) {
          bestQuotient = q;
          bestId = rv.id;
        }
      }
      regionCountMap[bestId] = (regionCountMap[bestId] ?? 0) + 1;
      regionSeatCache.set(region.id, regionCountMap);
      seatTotals[bestId] = (seatTotals[bestId] ?? 0) + 1;
    }
    regionSeatCache.delete(region.id);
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

const regionSeatCache = new Map<string, Record<string, number>>();
