import {
  AchievementRecord,
  CommunityNamePack,
  GameState,
  PersistentMeta,
} from '../types/game';

const ACTIVE_SAVE_KEY = 'sd_active_campaign_v1';
const META_KEY = 'sd_persistent_meta_v1';
const COMMUNITY_PACK_KEY = 'sd_community_pack_v1';

export function loadActiveCommunityPack(): CommunityNamePack | null {
  try {
    const raw = localStorage.getItem(COMMUNITY_PACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CommunityNamePack;
    if (
      !parsed ||
      parsed.type !== 'sd_community_pack' ||
      typeof parsed.countries !== 'object' ||
      !parsed.countries
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveCommunityPack(pack: CommunityNamePack | null): void {
  try {
    if (!pack) {
      localStorage.removeItem(COMMUNITY_PACK_KEY);
    } else {
      localStorage.setItem(COMMUNITY_PACK_KEY, JSON.stringify(pack));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.version !== 'number' || !parsed.parties || !parsed.regions) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(ACTIVE_SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(ACTIVE_SAVE_KEY);
  } catch {
    // ignore
  }
}

export function loadPersistentMeta(): PersistentMeta {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) {
      return {
        gamesPlayed: 0,
        act1Wins: 0,
        act2Wins: 0,
        defeats: 0,
        achievements: [],
      };
    }
    return JSON.parse(raw) as PersistentMeta;
  } catch {
    return {
      gamesPlayed: 0,
      act1Wins: 0,
      act2Wins: 0,
      defeats: 0,
      achievements: [],
    };
  }
}

export function savePersistentMeta(meta: PersistentMeta): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function unlockAchievement(
  meta: PersistentMeta,
  achievement: Omit<AchievementRecord, 'unlockedAt'>
): PersistentMeta {
  if (meta.achievements.some((a) => a.id === achievement.id)) {
    return meta;
  }
  const updated: PersistentMeta = {
    ...meta,
    achievements: [
      ...meta.achievements,
      { ...achievement, unlockedAt: Date.now() },
    ],
  };
  savePersistentMeta(updated);
  return updated;
}

export function exportGameStateJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedJson(rawJson: string):
  | { ok: true; kind: 'save'; state: GameState }
  | { ok: true; kind: 'community'; pack: CommunityNamePack }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'El JSON no tiene un objeto válido.' };
    }

    if (
      parsed.type === 'sd_community_pack' &&
      parsed.countries &&
      typeof parsed.countries === 'object'
    ) {
      const pack = parsed as unknown as CommunityNamePack;
      return {
        ok: true,
        kind: 'community',
        pack: {
          type: 'sd_community_pack',
          packName: pack.packName || 'Paquete Comunitario Personalizado',
          attribution:
            pack.attribution ||
            'Creado por la comunidad. Save Democracy by XivIoT no se hace responsable de este paquete.',
          countries: pack.countries,
        },
      };
    }

    const maybeState = parsed as unknown as GameState;
    if (
      Array.isArray(maybeState.parties) &&
      Array.isArray(maybeState.regions) &&
      Array.isArray(maybeState.worldBlocs) &&
      typeof maybeState.day === 'number'
    ) {
      return {
        ok: true,
        kind: 'save',
        state: { ...maybeState, speed: 0, activeEvent: null },
      };
    }

    return {
      ok: false,
      error:
        'El JSON no corresponde a una partida válida ni a un paquete comunitario (sd_community_pack).',
    };
  } catch {
    return {
      ok: false,
      error: 'No se pudo analizar el JSON proporcionado. Verifica la sintaxis.',
    };
  }
}
