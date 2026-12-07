import { useCallback, useEffect, useRef, useState } from 'react';
import { OFFICIAL_COMMUNITY_REAL_NAMES_PACK } from '../data/communityRealNames';
import { soundEngine } from '../engine/soundEngine';
import {
  clearSavedGame,
  loadActiveCommunityPack,
  loadPersistentMeta,
  loadSavedGame,
  parseImportedJson,
  saveActiveCommunityPack,
  saveGameState,
  savePersistentMeta,
  unlockAchievement,
} from '../engine/storage';
import {
  applyCommunityPackToGameState,
  collectMapBubble,
  createInitialGameState,
  executeCovertAction,
  resolveActiveEvent,
  stepGameTick,
  transitionToAct2,
  unlockTechNode,
} from '../engine/tickEngine';
import {
  CommunityNamePack,
  DoctrineId,
  GameSpeed,
  GameState,
  PersistentMeta,
  PlayerSetupConfig,
  RegimeChoiceId,
} from '../types/game';

const SPEED_INTERVALS: Record<GameSpeed, number | null> = {
  0: null,
  1: 950,
  2: 460,
  3: 210,
};

export function useGameEngine() {
  const [savedExists, setSavedExists] = useState<boolean>(() => !!loadSavedGame());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [communityPack, setCommunityPack] = useState<CommunityNamePack | null>(() =>
    loadActiveCommunityPack()
  );
  const [meta, setMeta] = useState<PersistentMeta>(() => loadPersistentMeta());
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());

  const stateRef = useRef<GameState | null>(gameState);
  stateRef.current = gameState;

  // Dynamic runtime SEO title & description sync (keeping canonical/og:url fixed)
  useEffect(() => {
    const descEl = document.querySelector('meta[name="description"]');
    if (!gameState) {
      document.title = 'Save Democracy by XivIoT – Juego de Estrategia Política';
      if (descEl) {
        descEl.setAttribute(
          'content',
          "Estrategia política en tiempo real en dos actos: conquista el parlamento nacional con reparto D'Hondt y expande tu bloque por el mundo. PWA offline."
        );
      }
      return;
    }

    if (gameState.act === 1) {
      document.title = `Acto I: ${gameState.countryName} (Día ${gameState.day}) · Save Democracy by XivIoT`;
      if (descEl) {
        descEl.setAttribute(
          'content',
          `Campaña electoral en ${gameState.countryName} (${gameState.parliamentName}). Gestiona Capital Político, D'Hondt y riesgo judicial en tiempo real.`
        );
      }
    } else {
      document.title = `Acto II: Partido Total (Día ${gameState.day}) · Save Democracy by XivIoT`;
      if (descEl) {
        descEl.setAttribute(
          'content',
          `Expansión global desde ${gameState.countryName} HQ frente a La Cura Democrática. Hegemonía en 20 bloques geopolíticos.`
        );
      }
    }
  }, [gameState?.act, gameState?.countryName, gameState?.day, gameState?.parliamentName]);

  // Continuous autosave
  useEffect(() => {
    if (gameState) {
      saveGameState(gameState);
      setSavedExists(true);
    }
  }, [gameState]);

  // Simulation loop
  useEffect(() => {
    if (!gameState || gameState.screen !== 'PLAYING' || gameState.activeEvent) {
      return;
    }
    const intervalMs = SPEED_INTERVALS[gameState.speed];
    if (!intervalMs) return;

    const id = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev) return prev;
        const { state: next, sideEffects } = stepGameTick(prev, Date.now());
        if (sideEffects.sound === 'crisis') {
          soundEngine.playAlertCrisis();
        } else if (sideEffects.sound === 'victory') {
          soundEngine.playVictoryFanfare();
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [gameState?.screen, gameState?.speed, gameState?.activeEvent]);

  // Crisis countdown timer (15s real-time)
  useEffect(() => {
    if (!gameState?.activeEvent || gameState.activeEvent.remainingSeconds === null) {
      return;
    }
    const id = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev?.activeEvent || prev.activeEvent.remainingSeconds === null) {
          return prev;
        }
        const nextSec = prev.activeEvent.remainingSeconds - 1;
        if (nextSec <= 0) {
          // Timeout: auto-select last option (worst / inaction penalty)
          const opts = prev.activeEvent.event.options;
          const fallbackOpt = opts[opts.length - 1];
          soundEngine.playAlertCrisis();
          return resolveActiveEvent(prev, fallbackOpt.id);
        }
        return {
          ...prev,
          activeEvent: {
            ...prev.activeEvent,
            remainingSeconds: nextSec,
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [gameState?.activeEvent?.event.id, gameState?.activeEvent?.remainingSeconds !== null]);

  // Track achievements & meta stats on screen transitions
  useEffect(() => {
    if (!gameState) return;
    if (gameState.screen === 'TRANSITION_ACT2') {
      setMeta((prev) => {
        let next: PersistentMeta = { ...prev, act1Wins: prev.act1Wins + 1 };
        next = unlockAchievement(next, {
          id: 'ach_act1_win',
          title: 'Mayoría Parlamentaria',
          description: `Ganaste el Acto I en ${gameState.countryName}.`,
        });
        savePersistentMeta(next);
        return next;
      });
    } else if (gameState.screen === 'VICTORY') {
      setMeta((prev) => {
        let next: PersistentMeta = { ...prev, act2Wins: prev.act2Wins + 1 };
        next = unlockAchievement(next, {
          id: 'ach_act2_win',
          title: 'Partido Total Planetario',
          description: 'Alcanzaste la hegemonía mundial en el Acto II.',
        });
        savePersistentMeta(next);
        return next;
      });
    } else if (gameState.screen === 'GAME_OVER') {
      setMeta((prev) => {
        const next: PersistentMeta = { ...prev, defeats: prev.defeats + 1 };
        savePersistentMeta(next);
        return next;
      });
    }
  }, [gameState?.screen]);

  const startNewCampaign = useCallback(
    (config: PlayerSetupConfig) => {
      const initial = createInitialGameState(config, communityPack);
      soundEngine.playNodeUnlock();
      setGameState(initial);
      setMeta((prev) => {
        const next = { ...prev, gamesPlayed: prev.gamesPlayed + 1 };
        savePersistentMeta(next);
        return next;
      });
    },
    [communityPack]
  );

  const resumeSavedCampaign = useCallback(() => {
    const saved = loadSavedGame();
    if (saved) {
      soundEngine.playClick();
      setGameState(applyCommunityPackToGameState(saved, communityPack));
    }
  }, [communityPack]);

  const exitToMenu = useCallback(() => {
    soundEngine.playClick();
    setGameState(null);
  }, []);

  const resetCampaign = useCallback(() => {
    clearSavedGame();
    setSavedExists(false);
    setGameState(null);
  }, []);

  const setSpeed = useCallback((speed: GameSpeed) => {
    soundEngine.playClick();
    setGameState((prev) => (prev ? { ...prev, speed } : prev));
  }, []);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (!prev || prev.screen !== 'PLAYING' || prev.activeEvent) return prev;
      soundEngine.playClick();
      return { ...prev, speed: prev.speed === 0 ? 1 : 0 };
    });
  }, []);

  const handleUnlockTech = useCallback((nodeId: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = unlockTechNode(prev, nodeId);
      if (next !== prev) {
        soundEngine.playNodeUnlock();
      }
      return next;
    });
  }, []);

  const handleCovertAction = useCallback((actionId: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = executeCovertAction(prev, actionId);
      if (next !== prev) {
        soundEngine.playClick();
      }
      return next;
    });
  }, []);

  const handleCollectBubble = useCallback((bubbleId: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = collectMapBubble(prev, bubbleId);
      if (next !== prev) {
        soundEngine.playBubbleCollect();
      }
      return next;
    });
  }, []);

  const handleResolveEvent = useCallback((optionId: string) => {
    setGameState((prev) => {
      if (!prev) return prev;
      soundEngine.playClick();
      return resolveActiveEvent(prev, optionId);
    });
  }, []);

  const handleTransitionAct2 = useCallback(
    (totalPartyName: string, doctrine: DoctrineId, regimeChoice: RegimeChoiceId) => {
      setGameState((prev) => {
        if (!prev) return prev;
        soundEngine.playVictoryFanfare();
        return transitionToAct2(prev, totalPartyName, doctrine, regimeChoice);
      });
    },
    []
  );

  const applyCommunityPack = useCallback((pack: CommunityNamePack | null) => {
    setCommunityPack(pack);
    saveActiveCommunityPack(pack);
    setGameState((prev) => (prev ? applyCommunityPackToGameState(prev, pack) : prev));
  }, []);

  const activateOfficialCommunityPack = useCallback(() => {
    soundEngine.playNodeUnlock();
    applyCommunityPack(OFFICIAL_COMMUNITY_REAL_NAMES_PACK);
  }, [applyCommunityPack]);

  const disableCommunityPack = useCallback(() => {
    soundEngine.playClick();
    applyCommunityPack(null);
  }, [applyCommunityPack]);

  const importJsonState = useCallback(
    (rawJson: string): { ok: boolean; kind?: 'save' | 'community'; error?: string } => {
      const parsed = parseImportedJson(rawJson);
      if (!parsed.ok) return parsed;
      if (parsed.kind === 'community') {
        soundEngine.playNodeUnlock();
        applyCommunityPack(parsed.pack);
        return { ok: true, kind: 'community' };
      }
      setGameState(applyCommunityPackToGameState(parsed.state, communityPack));
      saveGameState(parsed.state);
      setSavedExists(true);
      return { ok: true, kind: 'save' };
    },
    [applyCommunityPack, communityPack]
  );

  const toggleMute = useCallback(() => {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    setIsMuted(next);
  }, []);

  return {
    gameState,
    communityPack,
    savedExists,
    meta,
    isMuted,
    startNewCampaign,
    resumeSavedCampaign,
    exitToMenu,
    resetCampaign,
    setSpeed,
    togglePause,
    handleUnlockTech,
    handleCovertAction,
    handleCollectBubble,
    handleResolveEvent,
    handleTransitionAct2,
    importJsonState,
    activateOfficialCommunityPack,
    disableCommunityPack,
    toggleMute,
  };
}
