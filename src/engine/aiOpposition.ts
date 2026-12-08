import { GameState } from '../types/game';
import { calculateDhondtSeats } from './dhondt';
import {
  clamp,
  getFullIdeologyVector,
  transferVotesToRivals,
  weightedIdeologyDistance,
} from './ideologyMath';

export interface AiActionOutcome {
  state: GameState;
  newsHeadline?: string;
  logTitle?: string;
  logDetail?: string;
}

/**
 * Evalúa periódicamente el avance del jugador y ejecuta contraataques activos,
 * inteligentes y adaptativos de la IA opositora en Acto I y Acto II.
 */
export function evaluateOppositionAi(state: GameState): AiActionOutcome {
  if (state.act === 2) {
    return evaluateAct2CoalitionAi(state);
  }

  const player = state.parties.find((p) => p.id === state.playerPartyId);
  if (!player) return { state };

  // React faster as player climbs the polls
  const minInterval =
    player.voteShare >= 28 ? 10 : player.voteShare >= 16 ? 12 : 14;
  if (state.day < 10 || state.day - state.lastAiActionDay < minInterval) {
    return { state };
  }
  if (player.voteShare < 5.5) return { state };

  const activeRivals = state.parties
    .filter((p) => p.id !== player.id && !p.isAbstention && !p.isBanned)
    .sort((a, b) => b.voteShare - a.voteShare);

  if (activeRivals.length === 0) return { state };

  const topRival = activeRivals[0];
  const secondRival = activeRivals[1] ?? topRival;
  const roll = Math.random();

  let nextState: GameState = {
    ...state,
    lastAiActionDay: state.day,
  };

  // 0. Reagrupamiento táctico si el principal rival cae demasiado bajo frente al jugador
  if (player.voteShare >= 26 && topRival.voteShare < 16) {
    const updatedParties = transferVotesToRivals(
      nextState.parties,
      player.id,
      [
        { partyId: topRival.id, gain: 1.9 },
        { partyId: secondRival.id, gain: 0.7 },
      ],
      0.22
    ).map((p) =>
      p.id === topRival.id
        ? { ...p, loyaltyFloor: Number(Math.min(24, p.loyaltyFloor + 1.2).toFixed(2)) }
        : p
    );

    nextState = {
      ...nextState,
      parties: updatedParties,
      alert: clamp(nextState.alert + 4, 0, 100),
      seatAllocation: calculateDhondtSeats(
        updatedParties,
        nextState.regions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };
    return {
      state: nextState,
      newsHeadline: `Voto útil opositor: ${topRival.shortName} absorbe descontento para frenar a ${player.shortName}`,
      logTitle: `IA Rival: Reagrupamiento (${topRival.shortName})`,
      logDetail: `${topRival.name} concentra el voto anti-${player.shortName} (+2.6% coalición opositora) y refuerza su suelo parlamentario.`,
    };
  }

  // 1. Cordón Sanitario / Gran Coalición cuando supera 19%
  if (player.voteShare >= 19 && !state.cordonSanitaireActive) {
    const boosted = transferVotesToRivals(
      nextState.parties,
      player.id,
      [
        { partyId: topRival.id, gain: 1.2 },
        { partyId: secondRival.id, gain: 0.8 },
      ],
      0.25
    ).map((p) =>
      p.id !== player.id && !p.isAbstention
        ? { ...p, loyaltyFloor: Number((p.loyaltyFloor + 1.4).toFixed(2)) }
        : p
    );

    nextState = {
      ...nextState,
      cordonSanitaireActive: true,
      alert: clamp(nextState.alert + 10, 0, 100),
      parties: boosted,
      seatAllocation: calculateDhondtSeats(
        boosted,
        nextState.regions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };
    return {
      state: nextState,
      newsHeadline: `Cordón sanitario: ${topRival.shortName} y ${secondRival.shortName} pactan frenar a ${player.shortName}`,
      logTitle: 'IA Rival: Cordón Sanitario Activo',
      logDetail:
        'Los partidos establecidos blindan su suelo (+1.4), coordinan voto útil (+2.0%) y elevan la Alerta (+10).',
    };
  }

  // 2. Contra-mitin y Ofensiva Territorial del Líder Opositor (roba votos y baja playerSupport)
  if (roll < 0.34) {
    const intensity = player.voteShare >= 28 ? 1.9 : 1.4;
    const boosted = transferVotesToRivals(
      nextState.parties,
      player.id,
      [
        { partyId: topRival.id, gain: intensity * 0.65 },
        { partyId: secondRival.id, gain: intensity * 0.35 },
      ],
      0.24
    );

    const targetIds = new Set(
      [...nextState.regions]
        .sort((a, b) => b.playerSupport - a.playerSupport)
        .slice(0, 3)
        .map((r) => r.id)
    );

    const updatedRegions = nextState.regions.map((r) =>
      targetIds.has(r.id)
        ? { ...r, playerSupport: clamp(r.playerSupport - 2.6, 0.5, 72) }
        : r
    );

    nextState = {
      ...nextState,
      parties: boosted,
      regions: updatedRegions,
      cohesion: clamp(nextState.cohesion - 3, 0, 100),
      seatAllocation: calculateDhondtSeats(
        boosted,
        updatedRegions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };

    return {
      state: nextState,
      newsHeadline: `Contraofensiva de ${topRival.shortName}: gira de choque recupera ${intensity.toFixed(1)}% de voto en feudos clave`,
      logTitle: `IA Rival: Ofensiva de ${topRival.shortName}`,
      logDetail: `${topRival.name} y ${secondRival.shortName} lanzan campaña coordinada y recuperan ${intensity.toFixed(1)}% de intención de voto.`,
    };
  }

  // 3. Pinza Ideológica 6D: el rival más cercano adopta tus ejes ganadores y recupera voto
  if (roll < 0.56) {
    const sortedByDist = [...activeRivals].sort(
      (a, b) =>
        weightedIdeologyDistance(a.ideology, player.ideology) -
        weightedIdeologyDistance(b.ideology, player.ideology)
    );
    const closest = sortedByDist[0];
    const pFull = getFullIdeologyVector(player.ideology);
    const cFull = getFullIdeologyVector(closest.ideology);
    const moveTowards = (from: number, to: number) =>
      clamp(Math.round(from + (to - from) * 0.35), -100, 100);

    const shiftedParties = transferVotesToRivals(
      nextState.parties.map((p) =>
        p.id === closest.id
          ? {
              ...p,
              ideology: {
                economic: moveTowards(cFull.economic, pFull.economic),
                social: moveTowards(cFull.social, pFull.social),
                sovereignty: moveTowards(cFull.sovereignty, pFull.sovereignty),
                ecology: moveTowards(cFull.ecology, pFull.ecology),
                institutional: moveTowards(cFull.institutional, pFull.institutional),
                technology: moveTowards(cFull.technology, pFull.technology),
              },
            }
          : p
      ),
      player.id,
      [{ partyId: closest.id, gain: 1.5 }],
      0.2
    );

    nextState = {
      ...nextState,
      parties: shiftedParties,
      cohesion: clamp(nextState.cohesion - 4, 0, 100),
      seatAllocation: calculateDhondtSeats(
        shiftedParties,
        nextState.regions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };

    return {
      state: nextState,
      newsHeadline: `${closest.shortName} gira su programa hacia el perfil de ${player.shortName} y frena tu avance`,
      logTitle: `IA Rival: Pinza Ideológica (${closest.shortName})`,
      logDetail: `${closest.name} copia parte de tu programa en los 6 ejes, recupera +1.5% y tensiona tu cohesión (-4%).`,
    };
  }

  // 4. Ofensiva de Lawfare y Contraloría sobre regiones fuertes + Sospecha
  const candidateRegions = nextState.regions
    .filter((r) => r.playerSupport > 10 && (!r.lawfareUntilDay || r.lawfareUntilDay < nextState.day))
    .sort((a, b) => b.playerSupport - a.playerSupport);

  if (roll < 0.74 && candidateRegions.length > 0 && (nextState.alert >= 20 || nextState.suspicion >= 28)) {
    const targets = candidateRegions.slice(0, player.voteShare >= 25 ? 2 : 1);
    const targetIds = new Set(targets.map((t) => t.id));
    const boosted = transferVotesToRivals(
      nextState.parties,
      player.id,
      [{ partyId: topRival.id, gain: 1.0 }],
      0.15
    );
    const updatedRegions = nextState.regions.map((r) =>
      targetIds.has(r.id)
        ? {
            ...r,
            lawfareUntilDay: nextState.day + 24,
            playerSupport: clamp(r.playerSupport - 2.0, 0.5, 72),
          }
        : r
    );

    const suspBump = nextState.suspicion >= 28 ? 7 : 3;
    nextState = {
      ...nextState,
      alert: clamp(nextState.alert + 5, 0, 100),
      suspicion: clamp(nextState.suspicion + suspBump, 0, 100),
      parties: boosted,
      regions: updatedRegions,
      seatAllocation: calculateDhondtSeats(
        boosted,
        updatedRegions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };

    const names = targets.map((t) => t.name).join(' y ');
    return {
      state: nextState,
      newsHeadline: `Lawfare y denuncias bloquean actos de ${player.shortName} en ${names}`,
      logTitle: `IA Rival: Ofensiva Judicial`,
      logDetail: `Recursos e inspecciones congelan campaña en ${names} 24 días (+${suspBump} Sospecha, -1.0% voto).`,
    };
  }

  // 5. Apagón Mediático / Censura algorítmica regional
  const urbanTargets = nextState.regions
    .filter((r) => r.urbanization >= 0.65 && (!r.censoredUntilDay || r.censoredUntilDay < nextState.day))
    .sort((a, b) => b.playerSupport - a.playerSupport)
    .slice(0, 2);

  if (roll < 0.88 && urbanTargets.length > 0 && nextState.alert >= 32) {
    const targetIds = new Set(urbanTargets.map((r) => r.id));
    const boosted = transferVotesToRivals(
      nextState.parties,
      player.id,
      [{ partyId: topRival.id, gain: 0.9 }],
      0.3
    );
    const updatedRegions = nextState.regions.map((r) =>
      targetIds.has(r.id) ? { ...r, censoredUntilDay: nextState.day + 20 } : r
    );

    nextState = {
      ...nextState,
      alert: clamp(nextState.alert + 5, 0, 100),
      parties: boosted,
      regions: updatedRegions,
      seatAllocation: calculateDhondtSeats(
        boosted,
        updatedRegions,
        nextState.playerPartyId,
        nextState.electoralThreshold
      ),
    };

    return {
      state: nextState,
      newsHeadline: `Restricción informativa en ${urbanTargets.map((u) => u.name).join(' y ')} recorta alcance de ${player.shortName}`,
      logTitle: 'IA Rival: Apagón Mediático Regional',
      logDetail: `Plataformas y medios locales limitan difusión durante 20 días en distritos urbanos clave.`,
    };
  }

  // 6. Ingeniería Electoral (umbral / adelanto) + Agitación territorial
  if (nextState.electoralThreshold < 7.5 && player.voteShare > 14 && Math.random() < 0.55) {
    const newThreshold = Number(Math.min(7.5, nextState.electoralThreshold + 1.2).toFixed(1));
    const snapShift = nextState.nextElectionDay - nextState.day > 38 ? 14 : 0;
    nextState = {
      ...nextState,
      electoralThreshold: newThreshold,
      nextElectionDay: nextState.nextElectionDay - snapShift,
      alert: clamp(nextState.alert + 5, 0, 100),
      seatAllocation: calculateDhondtSeats(
        nextState.parties,
        nextState.regions,
        nextState.playerPartyId,
        newThreshold
      ),
    };
    return {
      state: nextState,
      newsHeadline: `Reforma electoral exprés sube la barrera al ${newThreshold}% en ${nextState.countryName}`,
      logTitle: 'IA Rival: Ingeniería Electoral',
      logDetail: `La cámara eleva el umbral al ${newThreshold}%${snapShift > 0 ? ' y adelanta las urnas 14 días' : ''}.`,
    };
  }

  // Contramanifestaciones locales (revuelta)
  const revoltTargets = [...nextState.regions]
    .sort((a, b) => b.playerSupport - a.playerSupport)
    .slice(0, 2);
  const revoltIds = new Set(revoltTargets.map((r) => r.id));
  const updatedRegions = nextState.regions.map((r) =>
    revoltIds.has(r.id)
      ? {
          ...r,
          revoltLevel: clamp((r.revoltLevel ?? 0) + 55, 0, 100),
          playerSupport: clamp(r.playerSupport - 1.8, 0.5, 72),
        }
      : r
  );
  const boosted = transferVotesToRivals(
    nextState.parties,
    player.id,
    [{ partyId: topRival.id, gain: 1.1 }],
    0.2
  );

  nextState = {
    ...nextState,
    cohesion: clamp(nextState.cohesion - 6, 0, 100),
    parties: boosted,
    regions: updatedRegions,
    seatAllocation: calculateDhondtSeats(
      boosted,
      updatedRegions,
      nextState.playerPartyId,
      nextState.electoralThreshold
    ),
  };

  return {
    state: nextState,
    newsHeadline: `Contramanifestaciones opositoras desgastan sedes de ${player.shortName} en ${revoltTargets.map((t) => t.name).join(' y ')}`,
    logTitle: 'IA Rival: Agitación Territorial',
    logDetail: 'Piquetes y contraprotestas reducen la cohesión (-6%) y frenan tu captación territorial.',
  };
}

/**
 * Contraofensivas activas de la Coalición Democrática Mundial en Acto II.
 */
function evaluateAct2CoalitionAi(state: GameState): AiActionOutcome {
  if (state.day - state.lastAiActionDay < 9) {
    return { state };
  }

  const roll = Math.random();
  let nextState: GameState = {
    ...state,
    lastAiActionDay: state.day,
  };

  // 1. Inyección de la Coalición en La Cura Democrática
  if (roll < 0.36) {
    const cureJump = 4.4;
    nextState = {
      ...nextState,
      globalCureProgress: clamp(
        Number((nextState.globalCureProgress + cureJump).toFixed(2)),
        0,
        100
      ),
      alert: clamp(nextState.alert + 6, 0, 100),
    };
    return {
      state: nextState,
      newsHeadline: 'La Coalición Internacional aprueba fondo de choque para La Cura Democrática',
      logTitle: 'Coalición Acto II: Aceleración de La Cura',
      logDetail: `Gobiernos aliados coordinan contramedidas (+${cureJump.toFixed(1)}% Cura Global, +6 Alerta).`,
    };
  }

  // 2. Contraofensiva en bloques bisagra (reduce influencia y puede revertir bloques recién tomados)
  const contestedBlocs = nextState.worldBlocs
    .filter((b) => !b.isHQ && b.playerInfluence >= 16 && b.playerInfluence <= 86)
    .sort((a, b) => b.playerInfluence - a.playerInfluence)
    .slice(0, 3);

  if (roll < 0.74 && contestedBlocs.length > 0) {
    const targetIds = new Set(contestedBlocs.map((b) => b.id));
    const updatedBlocs = nextState.worldBlocs.map((b) => {
      if (!targetIds.has(b.id)) return b;
      const drop = 8.0;
      const nextInf = clamp(Number((b.playerInfluence - drop).toFixed(2)), 0, 100);
      return {
        ...b,
        playerInfluence: nextInf,
        isControlled: nextInf >= 60,
        revoltLevel: clamp(b.revoltLevel + 48, 0, 100),
        alertLevel: clamp(b.alertLevel + 10, 0, 100),
      };
    });

    nextState = {
      ...nextState,
      worldBlocs: updatedBlocs,
      alert: clamp(nextState.alert + 5, 0, 100),
      globalCureProgress: clamp(Number((nextState.globalCureProgress + 1.4).toFixed(2)), 0, 100),
    };
    return {
      state: nextState,
      newsHeadline: `Resistencia cívica en ${contestedBlocs.map((b) => b.name).join(', ')} hace retroceder al Partido Total`,
      logTitle: 'Coalición Acto II: Contraofensiva en Bloques',
      logDetail: `Alianzas locales recuperan terreno (-8.0% influencia en ${contestedBlocs.length} bloques estratégicos).`,
    };
  }

  // 3. Presión financiera y disidencia sobre el Cuartel General (HQ)
  nextState = {
    ...nextState,
    hqStability: clamp(nextState.hqStability - 11, 0, 100),
    cohesion: clamp(nextState.cohesion - 6, 0, 100),
    alert: clamp(nextState.alert + 7, 0, 100),
    globalCureProgress: clamp(Number((nextState.globalCureProgress + 2.4).toFixed(2)), 0, 100),
  };

  return {
    state: nextState,
    newsHeadline: `Sanciones y movilizaciones opositoras golpean la estabilidad del HQ en ${nextState.countryName}`,
    logTitle: 'Coalición Acto II: Presión sobre el HQ',
    logDetail: 'Sanciones exteriores y protestas domésticas erosionan la estabilidad del HQ (-11%) y tu cohesión (-6%).',
  };
}
