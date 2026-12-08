import { COVERT_ACTIONS } from '../data/covertActions';
import {
  applyCommunityOverridesToScenario,
  getCountryScenario,
} from '../data/countries';
import { getTechNodeById } from '../data/tech/techRegistry';
import { WORLD_BLOCS } from '../data/worldBlocs';
import {
  BubbleType,
  CommunityNamePack,
  DoctrineId,
  GameState,
  IdeologyVector,
  MapBubble,
  PlayerSetupConfig,
  RegimeChoiceId,
  TechNode,
} from '../types/game';
import { evaluateOppositionAi } from './aiOpposition';
import { calculateDhondtSeats } from './dhondt';
import {
  applyEventEffects,
  calculateGlobalInfluence,
  pickEligibleEvent,
} from './eventEngine';
import {
  applyVoteDelta,
  clamp,
  evaluateIdeologyShiftImpact,
  normalizePartyVotes,
  shiftIdeologyVector,
} from './ideologyMath';

const BUBBLE_TYPES: Array<{
  type: BubbleType;
  label: string;
  cpReward: number;
  voteReward: number;
}> = [
  { type: 'scandal', label: 'Escándalo rival', cpReward: 6, voteReward: 0.9 },
  { type: 'strike', label: 'Huelga local', cpReward: 5, voteReward: 0.8 },
  { type: 'viral', label: 'Momento viral', cpReward: 7, voteReward: 1.0 },
  { type: 'funding', label: 'Aporte cívico', cpReward: 10, voteReward: 0.4 },
];

export function computeTechModifiers(unlockedIds: string[]) {
  let spreadRate = 1.0;
  let cpBonus = 0;
  let floorPenetration = 0;
  let hqStabilityPerDay = 0;
  let globalSpreadBonus = 0;
  let cureSlowdown = 0;

  for (const id of unlockedIds) {
    const node = getTechNodeById(id);
    if (!node) continue;
    spreadRate += node.effects.spreadRate ?? 0;
    cpBonus += node.effects.cpGeneration ?? 0;
    floorPenetration += node.effects.floorPenetration ?? 0;
    hqStabilityPerDay += node.effects.hqStabilityDelta ?? 0;
    globalSpreadBonus += node.effects.globalSpreadBonus ?? 0;
    cureSlowdown += node.effects.cureSlowdown ?? 0;
  }

  return {
    spreadRate,
    cpBonus,
    floorPenetration,
    hqStabilityPerDay,
    globalSpreadBonus,
    cureSlowdown: clamp(cureSlowdown, 0, 0.72),
  };
}

export function createInitialGameState(
  config: PlayerSetupConfig,
  communityPack: CommunityNamePack | null = null
): GameState {
  const scenario = applyCommunityOverridesToScenario(
    getCountryScenario(config.countryId),
    communityPack
  );
  const c = config.customIdeology;
  const baseIdeology: IdeologyVector = {
    economic:
      c?.economic ??
      (config.startingAxis === 'economic' ? config.startingOrientation * 52 : 0),
    social:
      c?.social ??
      (config.startingAxis === 'social' ? config.startingOrientation * 52 : 0),
    sovereignty:
      c?.sovereignty ??
      (config.startingAxis === 'sovereignty' ? config.startingOrientation * 52 : 0),
    ecology:
      c?.ecology ??
      (config.startingAxis === 'ecology' ? config.startingOrientation * 52 : 0),
    institutional:
      c?.institutional ??
      (config.startingAxis === 'institutional' ? config.startingOrientation * 52 : 0),
    technology:
      c?.technology ??
      (config.startingAxis === 'technology' ? config.startingOrientation * 52 : 0),
  };

  const playerPartyId = 'player_party';
  const startVote = 4.2;
  const scaledRivals = scenario.parties.map((p) => ({
    ...p,
    voteShare: Number((p.voteShare * ((100 - startVote) / 100)).toFixed(2)),
  }));

  const parties = normalizePartyVotes([
    {
      id: playerPartyId,
      name: config.partyName.trim() || 'Frente Cívico',
      shortName: config.shortName.trim().toUpperCase().slice(0, 8) || 'FCV',
      color: config.color,
      ideology: baseIdeology,
      voteShare: startVote,
      loyaltyFloor: 2.0,
      isPlayer: true,
    },
    ...scaledRivals,
  ]);

  const nonCapitalRegions = scenario.regions.filter(
    (r) => r.id !== scenario.capitalRegionId
  );
  const universityRegion =
    [...nonCapitalRegions].sort(
      (a, b) => b.urbanization - a.urbanization || b.population - a.population
    )[0] ?? scenario.regions[0];
  const ruralRegion =
    [...scenario.regions].sort(
      (a, b) => a.urbanization - b.urbanization || a.population - b.population
    )[0] ?? scenario.regions[0];
  const borderRegion =
    [...nonCapitalRegions].sort(
      (a, b) => (b.neighbors?.length ?? 0) - (a.neighbors?.length ?? 0)
    )[0] ?? scenario.regions[0];

  let groundZeroId = scenario.capitalRegionId;
  if (config.groundZeroType === 'peripheral') {
    groundZeroId = scenario.peripheralRegionId;
  } else if (config.groundZeroType === 'university') {
    groundZeroId = universityRegion.id;
  } else if (config.groundZeroType === 'rural') {
    groundZeroId = ruralRegion.id;
  } else if (config.groundZeroType === 'border') {
    groundZeroId = borderRegion.id;
  } else if (config.groundZeroType === 'custom' && config.customGroundZeroRegionId) {
    const exists = scenario.regions.some((r) => r.id === config.customGroundZeroRegionId);
    groundZeroId = exists ? config.customGroundZeroRegionId : scenario.capitalRegionId;
  }

  const groundRegionMeta = scenario.regions.find((r) => r.id === groundZeroId);
  const borderNeighbors = new Set(groundRegionMeta?.neighbors ?? []);

  const isCapitalStart = config.groundZeroType === 'capital';
  const regions = scenario.regions.map((r) => {
    const isStart = r.id === groundZeroId;
    const isBorderAdj = config.groundZeroType === 'border' && borderNeighbors.has(r.id);
    return {
      ...r,
      playerSupport: isStart
        ? config.groundZeroType === 'border'
          ? 17
          : 15
        : isBorderAdj
          ? 8
          : 2.5,
      alertLevel: isStart
        ? isCapitalStart
          ? 28
          : config.groundZeroType === 'rural'
            ? 2
            : 6
        : 3,
    };
  });

  const startStatsByType: Record<
    PlayerSetupConfig['groundZeroType'],
    { alert: number; cohesion: number; cp: number; summary: string }
  > = {
    capital: {
      alert: 24,
      cohesion: 72,
      cp: 28,
      summary: 'Ciudad Cero en capital: +50% difusión mediática inicial con +35% Alerta Institucional.',
    },
    peripheral: {
      alert: 7,
      cohesion: 94,
      cp: 28,
      summary: 'Ciudad Cero industrial/periférica: +40% bonificación de Cohesión Interna y baja vigilancia.',
    },
    university: {
      alert: 11,
      cohesion: 86,
      cp: 42,
      summary: 'Distrito universitario: +14 CP extra de arranque y cantera de portavoces.',
    },
    rural: {
      alert: 2,
      cohesion: 96,
      cp: 26,
      summary: 'Comarca agraria/rural: Alerta mínima (2%) y altísima Cohesión de base (96%).',
    },
    border: {
      alert: 9,
      cohesion: 84,
      cp: 30,
      summary: 'Corredor fronterizo/logístico: contagio inmediato del 8% a todas las regiones vecinas.',
    },
    custom: {
      alert: 9,
      cohesion: 86,
      cp: 30,
      summary: `Despliegue táctico selectivo en ${groundRegionMeta?.name ?? scenario.name}.`,
    },
  };

  const startSetup = startStatsByType[config.groundZeroType];

  const seatAllocation = calculateDhondtSeats(
    parties,
    regions,
    playerPartyId,
    scenario.electoralThreshold
  );

  const groundRegion = regions.find((r) => r.id === groundZeroId);

  return {
    version: 1,
    screen: 'PLAYING',
    act: 1,
    day: 1,
    speed: 1,
    countryId: scenario.id,
    countryName: scenario.name,
    parliamentName: scenario.parliamentName,
    totalSeats: scenario.totalSeats,
    majoritySeats: scenario.majoritySeats,
    electoralThreshold: scenario.electoralThreshold,
    electionCycleDays: scenario.electionCycleDays,
    nextElectionDay: scenario.electionCycleDays,
    electionCycleIndex: 1,
    maxElectionCycles: scenario.maxElectionCycles,

    playerPartyId,
    politicalCapital: startSetup.cp,
    cohesion: startSetup.cohesion,
    alert: startSetup.alert,
    suspicion: 4,
    suspicionJitterSeed: 0.35,

    hqStability: 78,
    globalCureProgress: 0,
    doctrine: null,
    regimeChoice: null,
    totalPartyName: null,

    parties,
    regions,
    worldBlocs: WORLD_BLOCS.map((b) => ({ ...b })),
    unlockedTechIds: [],
    clandestine: {
      active: false,
      shellName: '',
      shellShortName: '',
      daysRemaining: 0,
      totalDays: 45,
      recoveryProgress: 0,
      originalPartyName: config.partyName.trim() || 'Frente Cívico',
      originalShortName: config.shortName.trim().toUpperCase().slice(0, 8) || 'FCV',
    },

    bubbles: [],
    activeEvent: null,
    eventCooldowns: {},
    usedUniqueEvents: [],
    covertCooldowns: {},
    queuedChainEventIds: [],
    cordonSanitaireActive: false,
    lastAiActionDay: 0,
    splinterCount: 0,
    newsTicker: [
      {
        id: 'news_init_1',
        day: 1,
        text: `${parties[0].name} (${parties[0].shortName}) lanza su campaña en ${groundRegion?.name ?? scenario.name}`,
        severity: 'info',
      },
      {
        id: 'news_init_2',
        day: 1,
        text: `Próxima cita electoral en ${scenario.name} programada dentro de ${scenario.electionCycleDays} días`,
        severity: 'info',
      },
    ],
    logs: [
      {
        id: 'log_init',
        day: 1,
        act: 1,
        title: `Despliegue en ${groundRegion?.name ?? scenario.name}`,
        detail: startSetup.summary,
        kind: 'system',
      },
    ],
    seatAllocation,
    gameOverReason: null,
    stats: {
      totalCpEarned: startSetup.cp,
      totalNodesUnlocked: 0,
      totalEventsResolved: 0,
      totalBubblesCollected: 0,
      totalBubblesMissed: 0,
      electionsHeld: 0,
      schismsTriggered: 0,
      clandestineActivations: 0,
      covertActionsUsed: 0,
      peakVoteShare: startVote,
    },
    lastSavedAt: Date.now(),
  };
}

export interface TickSideEffects {
  sound?: 'crisis' | 'victory';
}

export function stepGameTick(
  prevState: GameState,
  nowMs: number
): { state: GameState; sideEffects: TickSideEffects } {
  if (prevState.screen !== 'PLAYING' || prevState.activeEvent || prevState.speed === 0) {
    return { state: prevState, sideEffects: {} };
  }

  let state: GameState = {
    ...prevState,
    day: prevState.day + 1,
    suspicionJitterSeed: Number(((Math.sin(prevState.day * 1.7) + 1) / 2).toFixed(3)),
  };
  const sideEffects: TickSideEffects = {};

  // Clean expired bubbles and penalize missed ones slightly
  const activeBubbles: MapBubble[] = [];
  let missedCount = 0;
  for (const b of state.bubbles) {
    if (b.expiresAtMs > nowMs) {
      activeBubbles.push(b);
    } else {
      missedCount += 1;
    }
  }
  if (missedCount > 0) {
    state.bubbles = activeBubbles;
    state.alert = clamp(state.alert + missedCount * 1.1, 0, 100);
    state.stats = {
      ...state.stats,
      totalBubblesMissed: state.stats.totalBubblesMissed + missedCount,
    };
  }

  const mods = computeTechModifiers(state.unlockedTechIds);
  const player = state.parties.find((p) => p.id === state.playerPartyId);
  const playerVote = player?.voteShare ?? 4;

  // Alert threshold penalties
  const hasShadowban = state.alert >= 25;
  const hasAsphyxia = state.alert >= 50;
  const hasLawfare = state.alert >= 75;
  const hasStateEmergency = state.alert >= 95;

  const hasBypassTech = state.unlockedTechIds.includes('media_fact_bypass');
  const shadowbanMultiplier = hasShadowban ? (hasBypassTech ? 0.85 : 0.6) : 1.0;
  const asphyxiaMultiplier = hasAsphyxia ? 0.62 : 1.0;
  const lawfarePenalty = hasLawfare ? 0.72 : 1.0;

  // 1. Capital Político Generation
  const baseCpRate =
    state.act === 1
      ? 0.42 + playerVote * 0.025
      : 0.75 + calculateGlobalInfluence(state) * 0.035;
  const doctrineCpMult =
    state.doctrine === 'technocratic_international' ? 1.2 : 1.0;
  const cpGain = Math.max(
    0.15,
    (baseCpRate + mods.cpBonus) * asphyxiaMultiplier * doctrineCpMult
  );
  state.politicalCapital = Number((state.politicalCapital + cpGain).toFixed(2));
  state.stats = {
    ...state.stats,
    totalCpEarned: Number((state.stats.totalCpEarned + cpGain).toFixed(2)),
  };

  // 2. Act I vs Act II Simulation
  if (state.act === 1) {
    const capitalBonus = state.regions.some((r) => r.isCapital && r.playerSupport > 12)
      ? 1.18
      : 1.0;
    const clandestinePenalty = state.clandestine.active ? 0.5 : 1.0;
    const cordonDrag = state.cordonSanitaireActive ? 0.74 : 1.0;

    // Realistic S-curve: early discovery momentum vs steep incumbency ceiling & suspicion leak
    const activeNodesBonus = Math.min(0.26, state.unlockedTechIds.length * 0.017);
    const rawDrive =
      (0.19 * mods.spreadRate * capitalBonus + activeNodesBonus) *
      shadowbanMultiplier *
      lawfarePenalty *
      clandestinePenalty *
      cordonDrag *
      (state.cohesion < 40 ? 0.65 : 1.0);
    const inertiaDecay = 0.13;
    const incumbencyGravity =
      Math.max(0, playerVote - 12) * 0.006 +
      Math.max(0, playerVote - 26) * 0.01 +
      Math.max(0, playerVote - 38) * 0.018;
    const suspicionLeak = state.suspicion >= 55 ? (state.suspicion - 50) * 0.004 : 0;

    const netGrowth = clamp(
      rawDrive - inertiaDecay - incumbencyGravity - suspicionLeak,
      -0.36,
      0.34
    );

    state.parties = applyVoteDelta(
      state.parties,
      state.playerPartyId,
      netGrowth,
      mods.floorPenetration,
      state.cordonSanitaireActive
    );

    const updatedPlayer = state.parties.find((p) => p.id === state.playerPartyId);
    const updatedVote = updatedPlayer?.voteShare ?? playerVote;
    if (updatedVote > state.stats.peakVoteShare) {
      state.stats = { ...state.stats, peakVoteShare: updatedVote };
    }

    // Regional diffusion across neighbors with lawfare, censorship, revolt and realistic 72% cap
    const prevSupportMap = new Map(state.regions.map((r) => [r.id, r.playerSupport]));
    state.regions = state.regions.map((r) => {
      const underLawfare = (r.lawfareUntilDay ?? 0) >= state.day;
      const underCensorship = (r.censoredUntilDay ?? 0) >= state.day;
      const revolt = r.revoltLevel ?? 0;
      const cooledRevolt = revolt > 0 ? Math.max(0, Number((revolt - 0.65).toFixed(1))) : 0;

      if (underLawfare) {
        return {
          ...r,
          revoltLevel: cooledRevolt,
          playerSupport: clamp(r.playerSupport - 0.18, 0.5, 72),
        };
      }
      if (underCensorship) {
        return {
          ...r,
          revoltLevel: cooledRevolt,
          playerSupport: clamp(r.playerSupport - 0.11, 0.5, 72),
        };
      }
      if (revolt >= 35) {
        return {
          ...r,
          revoltLevel: cooledRevolt,
          playerSupport: clamp(r.playerSupport - 0.14, 0.5, 72),
        };
      }

      const neighborBoost = (r.neighbors ?? []).reduce(
        (acc, nId) => acc + ((prevSupportMap.get(nId) ?? 0) > 22 ? 0.05 : 0),
        0
      );
      const localCeiling = clamp(updatedVote * 1.18 + 6, 4, 66);
      const ceilingPull =
        r.playerSupport > localCeiling
          ? Math.max(-0.45, (localCeiling - r.playerSupport) * 0.06)
          : 0;
      const localRate =
        (0.1 * mods.spreadRate * (0.65 + r.urbanization * 0.6) + neighborBoost) *
        shadowbanMultiplier *
        clandestinePenalty *
        cordonDrag;
      const delta = (netGrowth >= 0 ? Math.min(localRate, Math.max(0.03, netGrowth * 1.15)) : netGrowth * 0.85) + ceilingPull;

      return {
        ...r,
        revoltLevel: cooledRevolt,
        playerSupport: clamp(r.playerSupport + delta, 0.5, 66),
        alertLevel: clamp(
          r.alertLevel + (state.alert > 55 ? 0.16 : -0.05),
          0,
          100
        ),
      };
    });

    state.seatAllocation = calculateDhondtSeats(
      state.parties,
      state.regions,
      state.playerPartyId,
      state.electoralThreshold
    );

    // Clandestine Marca Blanca recovery countdown
    if (state.clandestine.active) {
      const nextDays = state.clandestine.daysRemaining - 1;
      const recovery = clamp(
        state.clandestine.recoveryProgress + (100 / state.clandestine.totalDays),
        0,
        100
      );
      if (nextDays <= 0) {
        state.clandestine = {
          ...state.clandestine,
          active: false,
          daysRemaining: 0,
          recoveryProgress: 100,
        };
        state.parties = state.parties.map((p) =>
          p.id === state.playerPartyId
            ? {
                ...p,
                name: state.clandestine.originalPartyName,
                shortName: state.clandestine.originalShortName,
              }
            : p
        );
        state.suspicion = clamp(state.suspicion - 35, 5, 100);
        state.logs = [
          {
            id: `log_cland_end_${state.day}`,
            day: state.day,
            act: 1 as const,
            title: 'Reconstitución Legal Completada',
            detail: 'La Marca Blanca absorbe la base social y restaura la operatividad legal del partido.',
            kind: 'system' as const,
          },
          ...state.logs,
        ].slice(0, 80);
      } else {
        state.clandestine = {
          ...state.clandestine,
          daysRemaining: nextDays,
          recoveryProgress: Number(recovery.toFixed(1)),
        };
      }
    }

    // AI Opposition active check
    const aiResult = evaluateOppositionAi(state);
    state = aiResult.state;
    if (aiResult.newsHeadline) {
      state.newsTicker = [
        {
          id: `news_ai_${state.day}`,
          day: state.day,
          text: aiResult.newsHeadline,
          severity: 'warning' as const,
        },
        ...state.newsTicker,
      ].slice(0, 14);
    }
    if (aiResult.logTitle && aiResult.logDetail) {
      state.logs = [
        {
          id: `log_ai_${state.day}`,
          day: state.day,
          act: 1 as const,
          title: aiResult.logTitle,
          detail: aiResult.logDetail,
          kind: 'ai' as const,
        },
        ...state.logs,
      ].slice(0, 80);
    }

    // Election check!
    if (state.day >= state.nextElectionDay) {
      state.stats = {
        ...state.stats,
        electionsHeld: state.stats.electionsHeld + 1,
      };
      const playerSeatEntry = state.seatAllocation.find((s) => s.isPlayer);
      const playerSeats = playerSeatEntry?.seats ?? 0;
      const topRivalSeats = Math.max(
        0,
        ...state.seatAllocation.filter((s) => !s.isPlayer).map((s) => s.seats)
      );
      const hasMajority =
        playerSeats >= state.majoritySeats &&
        !state.clandestine.active &&
        state.cohesion >= 30;
      const hasStrongPlurality =
        !state.cordonSanitaireActive &&
        !state.clandestine.active &&
        updatedVote >= 45 &&
        playerSeats >= Math.ceil(state.majoritySeats * 0.94) &&
        playerSeats - topRivalSeats >= Math.ceil(state.totalSeats * 0.08) &&
        state.cohesion >= 35;

      if (hasMajority || hasStrongPlurality) {
        state.screen = 'TRANSITION_ACT2';
        state.speed = 0;
        sideEffects.sound = 'victory';
        state.logs = [
          {
            id: `log_win_act1_${state.day}`,
            day: state.day,
            act: 1 as const,
            title: `Victoria Electoral en ${state.countryName}`,
            detail: `Logras ${playerSeats} escaños (${updatedVote.toFixed(1)}% voto). Listo para la Refundación del Partido Total.`,
            kind: 'election' as const,
          },
          ...state.logs,
        ].slice(0, 80);
        return { state, sideEffects };
      }

      // On final electoral cycle, failing to secure majority/strong plurality ends the campaign
      if (state.electionCycleIndex >= state.maxElectionCycles) {
        state.screen = 'GAME_OVER';
        state.gameOverReason = 'POLITICAL_BANKRUPTCY';
        state.speed = 0;
        sideEffects.sound = 'crisis';
        return { state, sideEffects };
      }

      if (
        state.electionCycleIndex >= 2 &&
        playerSeats < Math.ceil(state.majoritySeats * 0.45)
      ) {
        state.cohesion = clamp(state.cohesion - 6, 0, 100);
      }

      state.electionCycleIndex += 1;
      state.nextElectionDay = state.day + state.electionCycleDays;
      state.newsTicker = [
        {
          id: `news_elec_${state.day}`,
          day: state.day,
          text: `Recuento en ${state.parliamentName}: ${updatedPlayer?.shortName ?? 'Partido'} logra ${playerSeats} escaños (${topRivalSeats} el #1 rival)`,
          severity: 'info' as const,
        },
        ...state.newsTicker,
      ].slice(0, 14);
      state.logs = [
        {
          id: `log_elec_${state.day}`,
          day: state.day,
          act: 1 as const,
          title: `Ciclo Electoral #${state.stats.electionsHeld}`,
          detail: `Resultado: ${playerSeats}/${state.totalSeats} escaños (${updatedVote.toFixed(1)}%). Insuficiente para mayoría (${state.majoritySeats}); la oposición mantiene ${state.totalSeats - playerSeats} escaños.`,
          kind: 'election' as const,
        },
        ...state.logs,
      ].slice(0, 80);
    }
  } else {
    // ACT II: World Blocs Expansion & HQ Management + Global Cure + Democratic Coalition AI
    const doctrineSpreadMult =
      state.doctrine === 'populist_bloc'
        ? 1.18
        : state.doctrine === 'ecosocial_vanguard'
          ? 1.1
          : 1.0;
    const doctrineCureSlow =
      state.doctrine === 'sovereign_front' ? 0.14 : 0;

    const prevInfMap = new Map(
      state.worldBlocs.map((b) => [b.id, b.playerInfluence])
    );

    state.worldBlocs = state.worldBlocs.map((bloc) => {
      if (bloc.isHQ) {
        return {
          ...bloc,
          playerInfluence: clamp(state.hqStability * 0.95 + 5, 45, 100),
          isControlled: state.hqStability >= 35,
        };
      }
      const affinityBoost = bloc.affinities.reduce((sum, affId) => {
        const affInf = prevInfMap.get(affId) ?? 0;
        return sum + (affInf >= 65 ? 0.14 : affInf >= 35 ? 0.04 : 0);
      }, 0);

      const stabilityDrag = bloc.democraticStability * 0.0042;
      const revoltDrag = bloc.revoltLevel >= 35 ? 0.16 : 0;
      const cooledRevolt =
        bloc.revoltLevel > 0 ? Math.max(0, Number((bloc.revoltLevel - 0.55).toFixed(1))) : 0;
      const activeDrive =
        (0.068 + mods.globalSpreadBonus * 0.34) *
        doctrineSpreadMult *
        shadowbanMultiplier *
        lawfarePenalty;

      const delta = activeDrive + affinityBoost - stabilityDrag - revoltDrag;
      const nextInf = clamp(bloc.playerInfluence + delta, 0, 100);
      return {
        ...bloc,
        revoltLevel: cooledRevolt,
        playerInfluence: Number(nextInf.toFixed(2)),
        isControlled: nextInf >= 60,
        alertLevel: clamp(bloc.alertLevel + (nextInf > 35 ? 0.14 : -0.04), 0, 100),
      };
    });

    // HQ Stability decay vs tech support
    const regimeHqDrift =
      state.regimeChoice === 'ban_opposition'
        ? -0.28
        : state.regimeChoice === 'absorb_defeated'
          ? -0.2
          : -0.13;
    const alertHqDrain = state.alert >= 65 ? -0.32 : 0;
    state.hqStability = clamp(
      state.hqStability + regimeHqDrift + alertHqDrain + mods.hqStabilityPerDay,
      0,
      100
    );

    // Active Coalition AI in Act II
    const act2Ai = evaluateOppositionAi(state);
    state = act2Ai.state;
    if (act2Ai.newsHeadline) {
      state.newsTicker = [
        {
          id: `news_ai2_${state.day}`,
          day: state.day,
          text: act2Ai.newsHeadline,
          severity: 'warning' as const,
        },
        ...state.newsTicker,
      ].slice(0, 14);
    }
    if (act2Ai.logTitle && act2Ai.logDetail) {
      state.logs = [
        {
          id: `log_ai2_${state.day}`,
          day: state.day,
          act: 2 as const,
          title: act2Ai.logTitle,
          detail: act2Ai.logDetail,
          kind: 'ai' as const,
        },
        ...state.logs,
      ].slice(0, 80);
    }

    if (state.hqStability <= 0) {
      state.screen = 'GAME_OVER';
      state.gameOverReason = 'HQ_COUP';
      state.speed = 0;
      sideEffects.sound = 'crisis';
      return { state, sideEffects };
    }

    // Global Cure ("La Cura Democrática")
    const globalInf = calculateGlobalInfluence(state);
    const controlledCount = state.worldBlocs.filter((b) => b.isControlled).length;
    const cureBase =
      0.41 +
      (globalInf / 100) * 0.38 +
      (hasStateEmergency ? 0.38 : state.alert >= 65 ? 0.18 : 0);
    const cureFactor = Math.max(0.28, 1 - mods.cureSlowdown - doctrineCureSlow);
    state.globalCureProgress = clamp(
      Number((state.globalCureProgress + cureBase * cureFactor).toFixed(2)),
      0,
      100
    );

    if (state.globalCureProgress >= 100) {
      state.screen = 'GAME_OVER';
      state.gameOverReason = 'GLOBAL_CURE_COMPLETE';
      state.speed = 0;
      sideEffects.sound = 'crisis';
      return { state, sideEffects };
    }

    if (globalInf >= 80 || (controlledCount >= 17 && globalInf >= 72)) {
      state.screen = 'VICTORY';
      state.speed = 0;
      sideEffects.sound = 'victory';
      state.logs = [
        {
          id: `log_win_act2_${state.day}`,
          day: state.day,
          act: 2 as const,
          title: 'Hegemonía Global Consolidada',
          detail: `Tu Partido Total controla ${controlledCount}/20 bloques (${globalInf.toFixed(1)}% influencia mundial).`,
          kind: 'election' as const,
        },
        ...state.logs,
      ].slice(0, 80);
      return { state, sideEffects };
    }
  }

  // 3. Cohesion & Schism Check (< 25%)
  if (state.cohesion < 25 && state.act === 1 && Math.random() < 0.08 && state.splinterCount < 2) {
    state = triggerInternalSchism(state);
    sideEffects.sound = 'crisis';
  }

  // 4. Natural Alert / Suspicion drift
  state.alert = clamp(state.alert - 0.04, 0, 100);
  if (state.suspicion > 5) {
    state.suspicion = clamp(state.suspicion - 0.03, 0, 100);
  }

  // 5. Suspicion = 100% -> Macrocausa Judicial / Clandestine Mode / Dissolution
  if (state.suspicion >= 100) {
    const canGoClandestine =
      !state.clandestine.active &&
      state.act === 1 &&
      (state.politicalCapital >= 16 || state.unlockedTechIds.includes('cov_shell_backup')) &&
      state.cohesion >= 22;

    if (canGoClandestine) {
      state = activateClandestineMode(state);
      sideEffects.sound = 'crisis';
    } else {
      state.screen = 'GAME_OVER';
      state.gameOverReason = 'DISSOLUTION_PRISON';
      state.speed = 0;
      sideEffects.sound = 'crisis';
      return { state, sideEffects };
    }
  }

  // 6. Spawn Map Bubbles (~every 7-12 days)
  if (state.bubbles.length < 3 && Math.random() < 0.14) {
    const bubble = spawnRandomBubble(state, nowMs);
    if (bubble) {
      state.bubbles = [...state.bubbles, bubble];
    }
  }

  // 7. Trigger Dynamic Event (~every 14-20 days)
  const shouldTriggerEvent =
    state.queuedChainEventIds.length > 0 ||
    (state.day > 6 && state.day % 11 === 0 && Math.random() < 0.65) ||
    (state.alert >= 75 && Math.random() < 0.09) ||
    (state.suspicion >= 72 && Math.random() < 0.09);

  if (shouldTriggerEvent) {
    const ev = pickEligibleEvent(state);
    if (ev) {
      const wasChained = state.queuedChainEventIds[0] === ev.id;
      state.queuedChainEventIds = wasChained
        ? state.queuedChainEventIds.slice(1)
        : state.queuedChainEventIds;
      state.activeEvent = {
        event: ev,
        remainingSeconds: ev.timerSeconds ?? null,
      };
      state.eventCooldowns = { ...state.eventCooldowns, [ev.id]: state.day };
      if (ev.unique) {
        state.usedUniqueEvents = [...state.usedUniqueEvents, ev.id];
      }
      if (ev.tier === 'crisis') {
        sideEffects.sound = 'crisis';
      }
    }
  }

  state.lastSavedAt = nowMs;
  return { state, sideEffects };
}

function triggerInternalSchism(state: GameState): GameState {
  const player = state.parties.find((p) => p.id === state.playerPartyId);
  if (!player) return state;

  const stolenVote = Number((player.voteShare * 0.3).toFixed(2));
  const splinterId = `splinter_${state.splinterCount + 1}`;
  const splinterShort = `${player.shortName.slice(0, 4)}-R`;

  const updatedParties = normalizePartyVotes([
    ...state.parties.map((p) =>
      p.id === player.id
        ? { ...p, voteShare: Math.max(1, p.voteShare - stolenVote) }
        : p
    ),
    {
      id: splinterId,
      name: `Corriente Crítica de ${player.shortName}`,
      shortName: splinterShort,
      color: '#F59E0B',
      ideology: shiftIdeologyVector(player.ideology, { economic: -15, social: -10 }),
      voteShare: stolenVote,
      loyaltyFloor: 1.5,
      isSplinter: true,
    },
  ]);

  const updatedRegions = state.regions.map((r, idx) =>
    idx % 3 === 0
      ? { ...r, playerSupport: clamp(r.playerSupport * 0.7, 0.5, 95) }
      : r
  );

  return {
    ...state,
    cohesion: 42,
    splinterCount: state.splinterCount + 1,
    parties: updatedParties,
    regions: updatedRegions,
    seatAllocation: calculateDhondtSeats(
      updatedParties,
      updatedRegions,
      state.playerPartyId,
      state.electoralThreshold
    ),
    stats: {
      ...state.stats,
      schismsTriggered: state.stats.schismsTriggered + 1,
    },
    newsTicker: [
      {
        id: `news_schism_${state.day}`,
        day: state.day,
        text: `CISMA INTERNO: El sector crítico funda ${splinterShort} y arrebata el 30% del apoyo de ${player.shortName}`,
        severity: 'critical' as const,
      },
      ...state.newsTicker,
    ].slice(0, 14),
    logs: [
      {
        id: `log_schism_${state.day}`,
        day: state.day,
        act: state.act,
        title: 'Cisma Interno por Baja Cohesión',
        detail: `La cohesión cayó bajo el 25%. Nace ${splinterShort} robando el 30% de tu voto y presencia territorial.`,
        kind: 'crisis' as const,
      },
      ...state.logs,
    ].slice(0, 80),
  };
}

export function activateClandestineMode(state: GameState): GameState {
  const hasBackup = state.unlockedTechIds.includes('cov_shell_backup');
  const cpCost = hasBackup ? 8 : 16;
  const player = state.parties.find((p) => p.id === state.playerPartyId);
  const shellName = `Plataforma Cívica ${player?.shortName ?? 'Renovación'}`;
  const shellShort = 'M-BLANCA';

  return {
    ...state,
    politicalCapital: Math.max(0, state.politicalCapital - cpCost),
    suspicion: 42,
    alert: clamp(state.alert + 10, 0, 100),
    clandestine: {
      active: true,
      shellName,
      shellShortName: shellShort,
      daysRemaining: hasBackup ? 30 : 45,
      totalDays: hasBackup ? 30 : 45,
      recoveryProgress: 0,
      originalPartyName: player?.name ?? state.clandestine.originalPartyName,
      originalShortName: player?.shortName ?? state.clandestine.originalShortName,
    },
    parties: state.parties.map((p) =>
      p.id === state.playerPartyId
        ? { ...p, name: shellName, shortName: shellShort }
        : p
    ),
    stats: {
      ...state.stats,
      clandestineActivations: state.stats.clandestineActivations + 1,
    },
    newsTicker: [
      {
        id: `news_cland_${state.day}`,
        day: state.day,
        text: `ILEGALIZACIÓN CAUTELAR: Siglas suspendidas. La base opera bajo Marca Blanca (${shellShort})`,
        severity: 'critical' as const,
      },
      ...state.newsTicker,
    ].slice(0, 14),
    logs: [
      {
        id: `log_cland_${state.day}`,
        day: state.day,
        act: state.act,
        title: 'Activado Modo Clandestinidad (Marca Blanca)',
        detail: `Auditoría judicial al 100%. Tus siglas quedan prohibidas temporalmente y transfieres votantes mediante ${shellName}.`,
        kind: 'crisis' as const,
      },
      ...state.logs,
    ].slice(0, 80),
  };
}

function spawnRandomBubble(state: GameState, nowMs: number): MapBubble | null {
  const template = BUBBLE_TYPES[Math.floor(Math.random() * BUBBLE_TYPES.length)];
  const durationMs = 6500;
  if (state.act === 1) {
    const r = state.regions[Math.floor(Math.random() * state.regions.length)];
    if (!r) return null;
    return {
      id: `bub_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      type: template.type,
      targetId: r.id,
      label: `${template.label} · ${r.name}`,
      x: r.labelX,
      y: r.labelY,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + durationMs,
      cpReward: template.cpReward,
      voteReward: template.voteReward,
    };
  }
  const b = state.worldBlocs[Math.floor(Math.random() * state.worldBlocs.length)];
  if (!b) return null;
  return {
    id: `bub_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    type: template.type,
    targetId: b.id,
    label: `${template.label} · ${b.name}`,
    x: b.labelX,
    y: b.labelY,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + durationMs,
    cpReward: template.cpReward + 4,
    voteReward: template.voteReward + 0.6,
  };
}

export function collectMapBubble(state: GameState, bubbleId: string): GameState {
  const bubble = state.bubbles.find((b) => b.id === bubbleId);
  if (!bubble) return state;

  let next: GameState = {
    ...state,
    bubbles: state.bubbles.filter((b) => b.id !== bubbleId),
    politicalCapital: Number((state.politicalCapital + bubble.cpReward).toFixed(2)),
    stats: {
      ...state.stats,
      totalCpEarned: Number((state.stats.totalCpEarned + bubble.cpReward).toFixed(2)),
      totalBubblesCollected: state.stats.totalBubblesCollected + 1,
    },
  };

  if (next.act === 1) {
    next.parties = applyVoteDelta(
      next.parties,
      next.playerPartyId,
      bubble.voteReward * 0.78,
      0.03,
      next.cordonSanitaireActive
    );
    next.regions = next.regions.map((r) =>
      r.id === bubble.targetId
        ? { ...r, playerSupport: clamp(r.playerSupport + bubble.voteReward * 1.9, 0.5, 72) }
        : r
    );
    next.seatAllocation = calculateDhondtSeats(
      next.parties,
      next.regions,
      next.playerPartyId,
      next.electoralThreshold
    );
  } else {
    next.worldBlocs = next.worldBlocs.map((b) =>
      b.id === bubble.targetId
        ? { ...b, playerInfluence: clamp(b.playerInfluence + bubble.voteReward * 3.0, 0, 100) }
        : b
    );
  }

  return next;
}

export function canUnlockTechNode(state: GameState, node: TechNode): { ok: boolean; reason?: string } {
  if (state.unlockedTechIds.includes(node.id)) {
    return { ok: false, reason: 'Ya desbloqueado' };
  }
  if (node.minAct > state.act) {
    return { ok: false, reason: 'Disponible en Acto II' };
  }
  if (state.politicalCapital < node.cost) {
    return { ok: false, reason: `Requiere ${node.cost} CP` };
  }
  const missingReq = node.requires.find((req) => !state.unlockedTechIds.includes(req));
  if (missingReq) {
    const reqNode = getTechNodeById(missingReq);
    return { ok: false, reason: `Requiere: ${reqNode?.name ?? missingReq}` };
  }
  const conflict = node.excludes.find((ex) => state.unlockedTechIds.includes(ex));
  if (conflict) {
    const confNode = getTechNodeById(conflict);
    return { ok: false, reason: `Incompatible con: ${confNode?.name ?? conflict}` };
  }
  return { ok: true };
}

export function unlockTechNode(state: GameState, nodeId: string): GameState {
  const node = getTechNodeById(nodeId);
  if (!node) return state;
  const check = canUnlockTechNode(state, node);
  if (!check.ok) return state;

  const playerBefore = state.parties.find((p) => p.id === state.playerPartyId);
  const coherence =
    playerBefore && node.ideologyShift
      ? evaluateIdeologyShiftImpact(playerBefore.ideology, node.ideologyShift)
      : null;

  const extraCohesion = coherence?.verdict === 'contradiction' ? coherence.cohesionDelta : 0;
  const extraAlert = coherence?.verdict === 'contradiction' ? coherence.alertDelta : 0;

  let next: GameState = {
    ...state,
    politicalCapital: Number((state.politicalCapital - node.cost).toFixed(2)),
    unlockedTechIds: [...state.unlockedTechIds, node.id],
    cohesion: clamp(state.cohesion + (node.effects.cohesionDelta ?? 0) + extraCohesion, 0, 100),
    alert: clamp(state.alert + (node.effects.alertDelta ?? 0) + extraAlert, 0, 100),
    suspicion: clamp(state.suspicion + node.suspicionGain, 0, 100),
    parties: state.parties.map((p) =>
      p.id === state.playerPartyId
        ? { ...p, ideology: shiftIdeologyVector(p.ideology, node.ideologyShift) }
        : p
    ),
    stats: {
      ...state.stats,
      totalNodesUnlocked: state.stats.totalNodesUnlocked + 1,
    },
    logs: [
      {
        id: `log_tech_${state.day}_${node.id}`,
        day: state.day,
        act: state.act,
        title: `Nodo activado: ${node.name}`,
        detail:
          coherence?.verdict === 'contradiction'
            ? `${node.description} (Fricción interna por giro en ${coherence.contradictionAxes.join('/')}: ${extraCohesion}% Cohesión)`
            : node.description,
        kind: 'tech' as const,
      },
      ...state.logs,
    ].slice(0, 80),
  };

  if (node.effects.hqStabilityDelta && next.act === 2) {
    next.hqStability = clamp(next.hqStability + node.effects.hqStabilityDelta * 12, 0, 100);
  }

  return next;
}

export function executeCovertAction(state: GameState, actionId: string): GameState {
  const action = COVERT_ACTIONS.find((a) => a.id === actionId);
  if (!action) return state;
  if (action.minAct && action.minAct > state.act) return state;
  if (state.politicalCapital < action.costCp) return state;
  const lastDay = state.covertCooldowns[action.id];
  if (lastDay !== undefined && state.day - lastDay < action.cooldownDays) {
    return state;
  }

  let next: GameState = {
    ...state,
    politicalCapital: Number(
      (state.politicalCapital - action.costCp + (action.effects.cpDelta ?? 0)).toFixed(2)
    ),
    cohesion: clamp(state.cohesion + (action.effects.cohesionDelta ?? 0), 0, 100),
    alert: clamp(state.alert + (action.effects.alertDelta ?? 0), 0, 100),
    suspicion: clamp(state.suspicion + (action.effects.suspicionDelta ?? 0), 0, 100),
    covertCooldowns: { ...state.covertCooldowns, [action.id]: state.day },
    stats: {
      ...state.stats,
      covertActionsUsed: state.stats.covertActionsUsed + 1,
    },
  };

  if (action.effects.voteDelta && next.act === 1) {
    next.parties = applyVoteDelta(
      next.parties,
      next.playerPartyId,
      action.effects.voteDelta,
      0.06,
      next.cordonSanitaireActive
    );
    next.seatAllocation = calculateDhondtSeats(
      next.parties,
      next.regions,
      next.playerPartyId,
      next.electoralThreshold
    );
  }

  if (action.effects.globalInfluenceDelta && next.act === 2) {
    const boost = action.effects.globalInfluenceDelta;
    next.worldBlocs = next.worldBlocs.map((b) =>
      b.isHQ ? b : { ...b, playerInfluence: clamp(b.playerInfluence + boost * 1.5, 0, 100) }
    );
  }

  if (action.effects.hqStabilityDelta && next.act === 2) {
    next.hqStability = clamp(next.hqStability + action.effects.hqStabilityDelta, 0, 100);
  }

  next.logs = [
    {
      id: `log_cov_${state.day}_${action.id}`,
      day: state.day,
      act: state.act,
      title: `Operación: ${action.name}`,
      detail: action.description,
      kind: action.category === 'illegal' ? ('crisis' as const) : ('system' as const),
    },
    ...next.logs,
  ].slice(0, 80);

  return next;
}

export function resolveActiveEvent(state: GameState, optionId: string): GameState {
  if (!state.activeEvent) return state;
  const { event } = state.activeEvent;
  const option = event.options.find((o) => o.id === optionId) ?? event.options[0];
  if (!option) return { ...state, activeEvent: null };

  const cost = option.costCp ?? 0;
  let next: GameState = {
    ...state,
    politicalCapital: Math.max(0, state.politicalCapital - cost),
    activeEvent: null,
    stats: {
      ...state.stats,
      totalEventsResolved: state.stats.totalEventsResolved + 1,
    },
  };

  const didFail =
    option.riskPercent !== undefined && Math.random() * 100 < option.riskPercent;
  const chosenEffects = didFail && option.failEffects ? option.failEffects : option.effects;

  next = applyEventEffects(
    next,
    chosenEffects,
    event.title,
    didFail ? `${option.label} (Complicación)` : option.label
  );

  return next;
}

export function applyCommunityPackToGameState(
  state: GameState,
  communityPack: CommunityNamePack | null
): GameState {
  const baseScenario = applyCommunityOverridesToScenario(
    getCountryScenario(state.countryId),
    communityPack
  );
  const partyById = new Map(baseScenario.parties.map((p) => [p.id, p]));
  const updatedParties = state.parties.map((p) => {
    if (p.isPlayer || p.isAbstention || p.isSplinter) return p;
    const ref = partyById.get(p.id);
    if (!ref) return p;
    return {
      ...p,
      name: ref.name,
      shortName: ref.shortName,
      leaderName: ref.leaderName,
    };
  });

  return {
    ...state,
    parties: updatedParties,
    seatAllocation: calculateDhondtSeats(
      updatedParties,
      state.regions,
      state.playerPartyId,
      state.electoralThreshold
    ),
  };
}

export function transitionToAct2(
  state: GameState,
  totalPartyName: string,
  doctrine: DoctrineId,
  regimeChoice: RegimeChoiceId
): GameState {
  const hqBlocMap: Record<string, string> = {
    es: 'bloc_iberia',
    pt: 'bloc_iberia',
    fr: 'bloc_france',
    nl: 'bloc_france',
    be: 'bloc_france',
    ie: 'bloc_uk',
    de: 'bloc_germany',
    at: 'bloc_germany',
    dk: 'bloc_germany',
    se: 'bloc_germany',
    fi: 'bloc_germany',
    it: 'bloc_italy',
    gr: 'bloc_italy',
    pl: 'bloc_easteu',
    cz: 'bloc_easteu',
    hu: 'bloc_easteu',
    ro: 'bloc_easteu',
    us: 'bloc_usa',
    mx: 'bloc_mexico',
    br: 'bloc_brazil',
    co: 'bloc_andes',
    pe: 'bloc_andes',
    ar: 'bloc_argentina',
    cl: 'bloc_argentina',
  };
  const hqBlocId = hqBlocMap[state.countryId] ?? 'bloc_iberia';

  let startHqStability = 78;
  let startCohesion = state.cohesion;
  let startAlert = 18;
  let startCp = state.politicalCapital + 45;

  if (regimeChoice === 'absorb_defeated') {
    startHqStability += 12;
    startCohesion = clamp(startCohesion - 22, 20, 100);
  } else if (regimeChoice === 'ban_opposition') {
    startHqStability += 16;
    startCp += 35;
    startAlert += 26;
  } else {
    startAlert = Math.max(8, startAlert - 8);
    startHqStability -= 6;
  }

  const worldBlocs = state.worldBlocs.map((b) => {
    if (b.id === hqBlocId) {
      return {
        ...b,
        isHQ: true,
        isControlled: true,
        playerInfluence: 92,
      };
    }
    const isIbero = b.affinities.includes(hqBlocId);
    return {
      ...b,
      isHQ: false,
      isControlled: false,
      playerInfluence: isIbero ? 14 : 3,
    };
  });

  const cleanTotalName = totalPartyName.trim() || `${state.parties[0].name} Total`;

  return {
    ...state,
    screen: 'PLAYING',
    act: 2,
    speed: 1,
    totalPartyName: cleanTotalName,
    doctrine,
    regimeChoice,
    hqStability: clamp(startHqStability, 25, 100),
    cohesion: startCohesion,
    alert: clamp(startAlert, 0, 100),
    politicalCapital: startCp,
    globalCureProgress: 6,
    worldBlocs,
    bubbles: [],
    activeEvent: null,
    newsTicker: [
      {
        id: `news_act2_${state.day}`,
        day: state.day,
        text: `REFUNDACIÓN: ${cleanTotalName} toma el poder en ${state.countryName} e inicia su expansión global`,
        severity: 'critical' as const,
      },
      ...state.newsTicker,
    ].slice(0, 14),
    logs: [
      {
        id: `log_act2_${state.day}`,
        day: state.day,
        act: 2 as const,
        title: `Acto II: Partido Total (${cleanTotalName})`,
        detail: `${state.countryName} queda establecido como Cuartel General (HQ). Alcanza el 80% de influencia mundial o 17 bloques antes de que La Cura Democrática llegue al 100%.`,
        kind: 'election' as const,
      },
      ...state.logs,
    ].slice(0, 80),
  };
}
