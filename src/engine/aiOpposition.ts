import { GameState } from '../types/game';
import { clamp, weightedIdeologyDistance } from './ideologyMath';

export interface AiActionOutcome {
  state: GameState;
  newsHeadline?: string;
  logTitle?: string;
  logDetail?: string;
}

/**
 * Evalúa periódicamente el avance del jugador y ejecuta contraataques activos de la IA opositora.
 */
export function evaluateOppositionAi(state: GameState): AiActionOutcome {
  if (state.act !== 1) return { state };
  if (state.day - state.lastAiActionDay < 22) return { state };

  const player = state.parties.find((p) => p.id === state.playerPartyId);
  if (!player) return { state };

  // Only react once player gains visible traction (> 7%)
  if (player.voteShare < 7) return { state };

  const roll = Math.random();
  let nextState: GameState = {
    ...state,
    lastAiActionDay: state.day,
  };

  // 1. Cordón Sanitario / Gran Coalición cuando supera 22%
  if (player.voteShare >= 22 && !state.cordonSanitaireActive) {
    nextState = {
      ...nextState,
      cordonSanitaireActive: true,
      alert: clamp(nextState.alert + 9, 0, 100),
      parties: nextState.parties.map((p) =>
        p.id !== player.id && !p.isAbstention
          ? { ...p, loyaltyFloor: Number((p.loyaltyFloor + 1.1).toFixed(2)) }
          : p
      ),
    };
    return {
      state: nextState,
      newsHeadline: `Cordón sanitario: partidos tradicionales pactan frenar a ${player.shortName}`,
      logTitle: 'IA Rival: Cordón Sanitario',
      logDetail: 'Los partidos establecidos cierran filas, blindan su suelo electoral y elevan la Alerta Institucional (+9).',
    };
  }

  // 2. Cooptación de discurso por el rival más cercano
  if (roll < 0.36) {
    const rivals = nextState.parties.filter(
      (p) => p.id !== player.id && !p.isAbstention && !p.isBanned && p.voteShare > 4
    );
    if (rivals.length > 0) {
      rivals.sort(
        (a, b) =>
          weightedIdeologyDistance(a.ideology, player.ideology) -
          weightedIdeologyDistance(b.ideology, player.ideology)
      );
      const closest = rivals[0];
      const moveTowards = (from: number, to: number) =>
        clamp(Math.round(from + (to - from) * 0.25), -100, 100);

      nextState = {
        ...nextState,
        parties: nextState.parties.map((p) =>
          p.id === closest.id
            ? {
                ...p,
                ideology: {
                  economic: moveTowards(p.ideology.economic, player.ideology.economic),
                  social: moveTowards(p.ideology.social, player.ideology.social),
                  sovereignty: moveTowards(p.ideology.sovereignty, player.ideology.sovereignty),
                },
              }
            : p
        ),
      };

      return {
        state: nextState,
        newsHeadline: `${closest.shortName} adopta propuestas clave de ${player.shortName} para frenar la fuga de votos`,
        logTitle: `Cooptación de Discurso (${closest.shortName})`,
        logDetail: `${closest.name} desplaza su programa hacia tu vector ideológico para neutralizar tu captación.`,
      };
    }
  }

  // 3. Ingeniería Electoral (subida de umbral o adelanto)
  if (roll < 0.68 && nextState.electoralThreshold < 6 && player.voteShare > 14) {
    const newThreshold = Math.min(7, nextState.electoralThreshold + 1.5);
    const snapShift = nextState.nextElectionDay - nextState.day > 35 ? 15 : 0;
    nextState = {
      ...nextState,
      electoralThreshold: newThreshold,
      nextElectionDay: nextState.nextElectionDay - snapShift,
      alert: clamp(nextState.alert + 4, 0, 100),
    };
    return {
      state: nextState,
      newsHeadline: `Reforma exprés eleva la barrera electoral al ${newThreshold.toFixed(1)}% en ${nextState.countryName}`,
      logTitle: 'IA Rival: Ingeniería Electoral',
      logDetail: `La mayoría parlamentaria eleva el umbral al ${newThreshold.toFixed(1)}%${snapShift > 0 ? ' y recorta 15 días al calendario electoral' : ''}.`,
    };
  }

  // 4. Ofensiva de Lawfare en una región fuerte del jugador
  const candidateRegions = nextState.regions
    .filter((r) => r.playerSupport > 12 && (!r.lawfareUntilDay || r.lawfareUntilDay < nextState.day))
    .sort((a, b) => b.playerSupport - a.playerSupport);

  if (candidateRegions.length > 0 && nextState.alert >= 20) {
    const targetRegion = candidateRegions[0];
    nextState = {
      ...nextState,
      alert: clamp(nextState.alert + 5, 0, 100),
      regions: nextState.regions.map((r) =>
        r.id === targetRegion.id ? { ...r, lawfareUntilDay: nextState.day + 22 } : r
      ),
    };
    return {
      state: nextState,
      newsHeadline: `Ofensiva judicial bloquea campaña de ${player.shortName} en ${targetRegion.name}`,
      logTitle: `Ofensiva de Lawfare (${targetRegion.name})`,
      logDetail: `Recursos administrativos congelan la actividad y recaudación en ${targetRegion.name} durante 22 días.`,
    };
  }

  return { state: nextState };
}
