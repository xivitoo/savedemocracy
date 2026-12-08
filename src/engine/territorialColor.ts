import { PoliticalParty, Region, WorldBloc } from '../types/game';
import { clamp, weightedIdeologyDistance } from './ideologyMath';

export interface RegionTerritorialView {
  playerColor: string;
  playerShare: number;
  rivalColor: string;
  rivalShortName: string;
  rivalName: string;
  rivalShare: number;
  conquestRatio: number; // 0..1 fraction visually eaten by playerColor
  isPlayerLeading: boolean;
}

const REGIONAL_STRONGHOLD_BONUS: Record<string, Record<string, number>> = {
  cataluna: { erc: 38, junts: 36, psc: 10 },
  pais_vasco: { pnv: 42, bildu: 40 },
  navarra: { bildu: 22, pnv: 14 },
  galicia: { pp: 14 },
  madrid: { pp: 12 },
  andalucia: { psoe: 6, pp: 8 },
  bayern: { cdu_csu: 26 },
  berlin: { gruene: 18, bsw_linke: 14 },
  sachsen: { afd: 26 },
  thueringen: { afd: 26 },
  brandenburg: { afd: 18 },
  sachsen_anhalt: { afd: 20 },
  mecklenburg: { afd: 18 },
  california: { dem: 22 },
  new_york: { dem: 20 },
  massachusetts: { dem: 24 },
  illinois: { dem: 14 },
  washington: { dem: 18 },
  texas: { gop: 16 },
  florida: { gop: 14 },
  alabama: { gop: 26 },
  wyoming: { gop: 32 },
  oklahoma: { gop: 28 },
  idaho: { gop: 26 },
  bahia: { pt_br: 24 },
  pernambuco: { pt_br: 20 },
  ceara: { pt_br: 20 },
  sao_paulo: { pl_br: 10, uniao_br: 8 },
  santa_catarina: { pl_br: 24 },
  parana: { pl_br: 16 },
  caba: { pro: 24, lla: 14 },
  buenos_aires: { uxp: 16 },
  cdmx: { morena: 14, mc: 8 },
  nuevo_leon: { mc: 22, pan: 12 },
  guanajuato: { pan: 24 },
  mazowieckie: { ko: 14 },
  podkarpackie: { pis: 24 },
  lubelskie: { pis: 20 },
  ile_de_france: { nfp: 14, ensemble: 10 },
  hauts_de_france: { rn: 22 },
  paca: { rn: 18 },
  lombardia: { fdi: 12, lega: 14 },
  emilia_romagna: { pd: 18 },
  toscana: { pd: 18 },
};

function hashRegion(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function computeRegionTerritorialView(
  region: Region,
  parties: PoliticalParty[],
  playerPartyId: string
): RegionTerritorialView {
  const playerParty = parties.find((p) => p.id === playerPartyId);
  const playerColor = playerParty?.color ?? '#2563EB';
  const playerShare = clamp(region.playerSupport, 0, 99);

  const rivals = parties.filter(
    (p) => p.id !== playerPartyId && !p.isAbstention && !p.isBanned
  );

  if (rivals.length === 0) {
    return {
      playerColor,
      playerShare,
      rivalColor: '#737373',
      rivalShortName: 'OPO',
      rivalName: 'Oposición',
      rivalShare: Math.max(0, 100 - playerShare),
      conquestRatio: clamp(playerShare / 55, 0, 1),
      isPlayerLeading: true,
    };
  }

  const seed = hashRegion(region.id);
  const urbFactor = (region.urbanization - 0.65) * 2; // negative = rural, positive = urban
  const econFactor = (region.economicHealth - 65) / 35;
  const strongholds = REGIONAL_STRONGHOLD_BONUS[region.id] ?? {};

  // Estimate each rival party's local strength in this specific region
  const scored = rivals.map((r, idx) => {
    const socialTilt = -(r.ideology.social ?? 0) / 100; // +1 progressive, -1 conservative
    const econTilt = (r.ideology.economic ?? 0) / 100;
    const urbanAffinity = socialTilt * urbFactor * 7;
    const wealthAffinity = econTilt * econFactor * 4.5;
    const deterministicSwing = (Math.sin((seed + idx * 0.37) * Math.PI * 2)) * 5.5;
    const stronghold = strongholds[r.id] ?? 0;

    // Slight distance effect when player grows: rivals ideologically closer to player bleed slightly faster
    const playerDist = playerParty
      ? weightedIdeologyDistance(playerParty.ideology, r.ideology)
      : 80;
    const bleedFactor = clamp(1 - (playerShare / 100) * (120 / (60 + playerDist)) * 0.65, 0.25, 1);

    const rawScore = Math.max(
      1,
      (r.voteShare + urbanAffinity + wealthAffinity + deterministicSwing + stronghold) *
        bleedFactor
    );
    return { party: r, rawScore };
  });

  const totalRaw = scored.reduce((s, item) => s + item.rawScore, 0) || 100;
  const remainingPool = Math.max(2, 92 - playerShare);

  const normalized = scored
    .map((item) => ({
      party: item.party,
      localShare: Number(((item.rawScore / totalRaw) * remainingPool).toFixed(1)),
    }))
    .sort((a, b) => b.localShare - a.localShare);

  const leader = normalized[0];
  const rivalShare = leader.localShare;
  const isPlayerLeading = playerShare >= rivalShare;

  // Compute how visually "eaten" the territory is by the player's color (0..1)
  let conquestRatio = 0;
  if (playerShare <= 1.2) {
    conquestRatio = 0;
  } else if (playerShare >= Math.max(48, rivalShare * 1.5)) {
    conquestRatio = 1;
  } else {
    const ratio = playerShare / (playerShare + rivalShare * 0.88);
    conquestRatio = clamp(ratio, 0.05, 0.98);
  }

  return {
    playerColor,
    playerShare,
    rivalColor: leader.party.color,
    rivalShortName: leader.party.shortName,
    rivalName: leader.party.name,
    rivalShare,
    conquestRatio,
    isPlayerLeading,
  };
}

const BLOC_RIVAL_COLORS: Record<string, string> = {
  bloc_usa: '#2563EB',
  bloc_mexico: '#8B1E2B',
  bloc_andes: '#D97706',
  bloc_brazil: '#16A34A',
  bloc_argentina: '#0EA5E9',
  bloc_uk: '#DC2626',
  bloc_iberia: '#EF4444',
  bloc_france: '#1E3A8A',
  bloc_germany: '#334155',
  bloc_italy: '#0284C7',
  bloc_easteu: '#4F46E5',
  bloc_russia: '#475569',
  bloc_maghreb: '#059669',
  bloc_middle_east: '#0D9488',
  bloc_africa_sub: '#15803D',
  bloc_india: '#EA580C',
  bloc_china: '#B91C1C',
  bloc_korea: '#6366F1',
  bloc_japan: '#E11D48',
  bloc_oceania: '#0369A1',
};

export interface BlocTerritorialView {
  playerColor: string;
  rivalColor: string;
  conquestRatio: number;
}

export function computeBlocTerritorialView(
  bloc: WorldBloc,
  playerColor: string
): BlocTerritorialView {
  const rivalColor = BLOC_RIVAL_COLORS[bloc.id] ?? '#475569';
  const conquestRatio = bloc.isHQ
    ? 1
    : bloc.playerInfluence <= 1
      ? 0
      : clamp(bloc.playerInfluence / 68, 0.04, 1);

  return {
    playerColor,
    rivalColor,
    conquestRatio,
  };
}

/**
 * Computes SVG linearGradient coordinates (x1, y1, x2, y2 in %) pointing from the
 * Ground Zero / origin center toward the target region so the player's color visibly
 * advances across the map like a territorial wave.
 */
export function computeConquestGradientVector(
  originCenter: [number, number] | null,
  targetCenter: [number, number] | null
): { x1: string; y1: string; x2: string; y2: string } {
  if (!originCenter || !targetCenter) {
    return { x1: '0%', y1: '50%', x2: '100%', y2: '50%' };
  }
  const dLat = targetCenter[0] - originCenter[0];
  const dLng = targetCenter[1] - originCenter[1];
  const dist = Math.hypot(dLat, dLng);
  if (dist < 0.05) {
    // Ground zero radiates from center-left outward
    return { x1: '10%', y1: '10%', x2: '90%', y2: '90%' };
  }
  // Direction from origin to target in SVG space (x = +lng, y = -lat)
  const ux = dLng / dist;
  const uy = -dLat / dist;
  const x1 = Math.round(50 - ux * 50);
  const y1 = Math.round(50 - uy * 50);
  const x2 = Math.round(50 + ux * 50);
  const y2 = Math.round(50 + uy * 50);
  return {
    x1: `${clamp(x1, 0, 100)}%`,
    y1: `${clamp(y1, 0, 100)}%`,
    x2: `${clamp(x2, 0, 100)}%`,
    y2: `${clamp(y2, 0, 100)}%`,
  };
}
