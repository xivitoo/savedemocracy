export type ActNumber = 1 | 2;
export type GameSpeed = 0 | 1 | 2 | 3;
export type TechBranch =
  | 'media'
  | 'discourse'
  | 'apparatus'
  | 'territorial'
  | 'digital'
  | 'covert'
  | 'global';
export type EventTier = 'easy' | 'medium' | 'crisis';
export type StartingAxis =
  | 'economic'
  | 'social'
  | 'sovereignty'
  | 'ecology'
  | 'institutional'
  | 'technology';
export type GroundZeroType =
  | 'capital'
  | 'peripheral'
  | 'university'
  | 'rural'
  | 'border'
  | 'custom';

export type ScreenMode =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'TRANSITION_ACT2'
  | 'VICTORY'
  | 'GAME_OVER';

export type GameOverReason =
  | 'DISSOLUTION_PRISON'
  | 'POLITICAL_BANKRUPTCY'
  | 'HQ_COUP'
  | 'GLOBAL_CURE_COMPLETE';

export type DoctrineId =
  | 'technocratic_international'
  | 'sovereign_front'
  | 'populist_bloc'
  | 'ecosocial_vanguard';

export type RegimeChoiceId =
  | 'absorb_defeated'
  | 'ban_opposition'
  | 'tutelary_democracy';

export type SidebarTab = 'tech' | 'parties' | 'covert' | 'log';

export interface IdeologyVector {
  economic: number;       // -100 (Izquierda/Estatal) a +100 (Derecha/Libre mercado)
  social: number;         // -100 (Progresista) a +100 (Conservador)
  sovereignty: number;    // -100 (Globalista/Federal) a +100 (Nacionalista/Centralista)
  ecology?: number;       // -100 (Productivista) a +100 (Ecosocial / Transición Verde)
  institutional?: number; // -100 (Asambleario / Populista) a +100 (Tecnocracia Institucional)
  technology?: number;    // -100 (Humanismo Analógico) a +100 (Aceleracionismo Digital)
}

export interface PoliticalParty {
  id: string;
  name: string;
  shortName: string;
  leaderName?: string;
  color: string;
  ideology: IdeologyVector;
  voteShare: number;      // 0 - 100
  loyaltyFloor: number;   // Suelo electoral mínimo difícil de penetrar
  isPlayer?: boolean;
  isBanned?: boolean;
  isSplinter?: boolean;
  isAbstention?: boolean;
}

export type RegionVisualState =
  | 'normal'
  | 'censored'
  | 'lawfare'
  | 'revolt'
  | 'controlled';

export interface Region {
  id: string;
  name: string;
  shortCode?: string;
  population: number;
  seats: number;
  urbanization: number;   // 0 - 1
  economicHealth: number; // 0 - 100
  playerSupport: number;  // 0 - 100
  alertLevel: number;     // 0 - 100
  lawfareUntilDay?: number;
  censoredUntilDay?: number;
  revoltLevel?: number;   // 0 - 100
  isCapital?: boolean;
  isPeripheralBonus?: boolean;
  svgPath: string;
  labelX: number;
  labelY: number;
  neighbors?: string[];
}

export type CountryGroup = 'UE' | 'EEUU' | 'LATAM';

export interface CountryScenario {
  id: string;
  name: string;
  group: CountryGroup;
  demonym: string;
  parliamentName: string;
  totalSeats: number;
  majoritySeats: number;
  electoralThreshold: number; // Porcentaje mínimo p.ej. 3 o 5
  electionCycleDays: number;
  maxElectionCycles: number;
  mapViewBox: string;
  description: string;
  regions: Region[];
  parties: PoliticalParty[];
  capitalRegionId: string;
  peripheralRegionId: string;
}

export interface CommunityPartyOverride {
  name: string;
  shortName: string;
  leaderName: string;
}

export interface CommunityNamePack {
  type: 'sd_community_pack';
  packName: string;
  attribution: string;
  countries: Record<string, Record<string, CommunityPartyOverride>>;
}

export interface WorldBloc {
  id: string;
  name: string;
  regionGroup: string;
  populationWeight: number; // % de influencia mundial (suma ~100)
  democraticStability: number; // 0 - 100 (resistencia base)
  playerInfluence: number; // 0 - 100
  alertLevel: number; // 0 - 100
  revoltLevel: number; // 0 - 100
  isHQ?: boolean;
  isControlled?: boolean;
  dominantLocalParty: string;
  localParties: string[];
  affinities: string[]; // IDs de bloques con contagio cultural/comercial
  svgPath: string;
  labelX: number;
  labelY: number;
}

export interface TechNode {
  id: string;
  branch: TechBranch;
  name: string;
  description: string;
  cost: number;
  minAct: ActNumber;
  requires: string[];
  excludes: string[];
  isIllegal: boolean;
  suspicionGain: number;
  ideologyShift?: Partial<IdeologyVector>;
  effects: {
    spreadRate?: number;
    cpGeneration?: number;
    cohesionDelta?: number;
    alertDelta?: number;
    floorPenetration?: number;
    hqStabilityDelta?: number;
    globalSpreadBonus?: number;
    cureSlowdown?: number;
  };
}

export interface EventEffects {
  voteDelta?: number;
  cpDelta?: number;
  cohesionDelta?: number;
  alertDelta?: number;
  suspicionDelta?: number;
  globalCureDelta?: number;
  hqStabilityDelta?: number;
  unlockTechId?: string;
  chainEventId?: string;
  banPlayerTempDays?: number;
  regionalLawfareDays?: number;
  ideologyShift?: Partial<IdeologyVector>;
}

export interface EventOption {
  id: string;
  label: string;
  summary: string;
  costCp?: number;
  riskPercent?: number; // Probabilidad de fallo o subida extra de sospecha
  effects: EventEffects;
  failEffects?: EventEffects;
}

export interface GameEvent {
  id: string;
  tier: EventTier;
  title: string;
  description: string;
  minAct: ActNumber;
  maxAct?: ActNumber;
  countries?: string[];
  tags: string[];
  weight: number;
  cooldownDays: number;
  unique?: boolean;
  timerSeconds?: number; // Obligatorio (15) en crisis
  triggerConditions?: {
    minVote?: number;
    maxVote?: number;
    minAlert?: number;
    minSuspicion?: number;
    maxCohesion?: number;
    requiresTech?: string[];
    excludesTech?: string[];
    onlyClandestine?: boolean;
  };
  options: EventOption[];
}

export type BubbleType = 'scandal' | 'strike' | 'viral' | 'funding';

export interface MapBubble {
  id: string;
  type: BubbleType;
  targetId: string; // regionId en Acto I o blocId en Acto II
  label: string;
  x: number;
  y: number;
  createdAtMs: number;
  expiresAtMs: number;
  cpReward: number;
  voteReward: number;
}

export interface TickerNews {
  id: string;
  day: number;
  text: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface ClandestineState {
  active: boolean;
  shellName: string;
  shellShortName: string;
  daysRemaining: number;
  totalDays: number;
  recoveryProgress: number; // 0 - 100
  originalPartyName: string;
  originalShortName: string;
}

export interface CovertAction {
  id: string;
  name: string;
  description: string;
  category: 'illegal' | 'coverup';
  costCp: number;
  cooldownDays: number;
  minAct?: ActNumber;
  effects: {
    voteDelta?: number;
    cohesionDelta?: number;
    alertDelta?: number;
    suspicionDelta?: number;
    cpDelta?: number;
    globalInfluenceDelta?: number;
    hqStabilityDelta?: number;
  };
}

export interface LogEntry {
  id: string;
  day: number;
  act: ActNumber;
  title: string;
  detail: string;
  kind: 'event' | 'tech' | 'ai' | 'crisis' | 'election' | 'system';
}

export interface SeatAllocation {
  partyId: string;
  shortName: string;
  name: string;
  color: string;
  seats: number;
  voteShare: number;
  isPlayer?: boolean;
}

export interface ActiveEventState {
  event: GameEvent;
  remainingSeconds: number | null;
}

export interface PlayerSetupConfig {
  countryId: string;
  partyName: string;
  shortName: string;
  color: string;
  startingAxis: StartingAxis;
  startingOrientation: -1 | 1;
  customIdeology?: Partial<IdeologyVector>;
  groundZeroType: GroundZeroType;
  customGroundZeroRegionId?: string;
}

export interface CampaignStats {
  totalCpEarned: number;
  totalNodesUnlocked: number;
  totalEventsResolved: number;
  totalBubblesCollected: number;
  totalBubblesMissed: number;
  electionsHeld: number;
  schismsTriggered: number;
  clandestineActivations: number;
  covertActionsUsed: number;
  peakVoteShare: number;
}

export interface GameState {
  version: number;
  screen: ScreenMode;
  act: ActNumber;
  day: number;
  speed: GameSpeed;
  countryId: string;
  countryName: string;
  parliamentName: string;
  totalSeats: number;
  majoritySeats: number;
  electoralThreshold: number;
  electionCycleDays: number;
  nextElectionDay: number;
  electionCycleIndex: number;
  maxElectionCycles: number;

  // Player party core metrics
  playerPartyId: string;
  politicalCapital: number;
  cohesion: number;         // 0 - 100
  alert: number;            // 0 - 100
  suspicion: number;        // 0 - 100 (real)
  suspicionJitterSeed: number;

  // Act II metrics
  hqStability: number;      // 0 - 100
  globalCureProgress: number; // 0 - 100
  doctrine: DoctrineId | null;
  regimeChoice: RegimeChoiceId | null;
  totalPartyName: string | null;

  // Entities
  parties: PoliticalParty[];
  regions: Region[];
  worldBlocs: WorldBloc[];
  unlockedTechIds: string[];
  clandestine: ClandestineState;

  // Dynamics & UI state
  bubbles: MapBubble[];
  activeEvent: ActiveEventState | null;
  eventCooldowns: Record<string, number>;
  usedUniqueEvents: string[];
  covertCooldowns: Record<string, number>;
  queuedChainEventIds: string[];
  cordonSanitaireActive: boolean;
  lastAiActionDay: number;
  splinterCount: number;
  newsTicker: TickerNews[];
  logs: LogEntry[];
  seatAllocation: SeatAllocation[];
  gameOverReason: GameOverReason | null;
  stats: CampaignStats;
  lastSavedAt: number;
}

export interface AchievementRecord {
  id: string;
  title: string;
  description: string;
  unlockedAt: number;
}

export interface PersistentMeta {
  gamesPlayed: number;
  act1Wins: number;
  act2Wins: number;
  defeats: number;
  achievements: AchievementRecord[];
}
