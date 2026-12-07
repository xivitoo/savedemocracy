import React from 'react';
import { Award, RotateCcw, ShieldX } from 'lucide-react';
import { calculateGlobalInfluence } from '../engine/eventEngine';
import { GameOverReason, GameState, PersistentMeta } from '../types/game';

interface EndScreenModalProps {
  state: GameState;
  meta: PersistentMeta;
  onRestart: () => void;
  onExportJson: () => void;
}

const DEFEAT_COPY: Record<GameOverReason, { title: string; detail: string }> = {
  DISSOLUTION_PRISON: {
    title: 'Disolución y Prisión',
    detail:
      'La Macrocausa Judicial alcanzó el 100% sin Capital Político ni Cohesión suficiente para activar la Marca Blanca. La cúpula ha sido inhabilitada.',
  },
  POLITICAL_BANKRUPTCY: {
    title: 'Irrelevancia y Bancarrota Política',
    detail:
      'Se agotaron los ciclos electorales por debajo del umbral decisivo y sin recursos para sostener el aparato.',
  },
  HQ_COUP: {
    title: 'Golpe / Contrarrevolución en el HQ',
    detail:
      'La estabilidad de tu Cuartel General colapsó mientras proyectabas poder al exterior.',
  },
  GLOBAL_CURE_COMPLETE: {
    title: 'Coalición Mundial Exitosa',
    detail:
      'La Cura Democrática alcanzó el 100%, neutralizando la red internacional del Partido Total.',
  },
};

export const EndScreenModal: React.FC<EndScreenModalProps> = ({
  state,
  meta,
  onRestart,
  onExportJson,
}) => {
  if (state.screen !== 'VICTORY' && state.screen !== 'GAME_OVER') return null;

  const isVictory = state.screen === 'VICTORY';
  const defeatInfo = state.gameOverReason
    ? DEFEAT_COPY[state.gameOverReason]
    : DEFEAT_COPY.POLITICAL_BANKRUPTCY;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-2xl max-h-[90dvh] overflow-y-auto tactical-scroll">
        <div className="flex items-center gap-2.5">
          {isVictory ? (
            <Award className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <ShieldX className="w-6 h-6 text-red-600 dark:text-red-400" />
          )}
          <h2 className="text-xl font-bold text-neutral-950 dark:text-neutral-100">
            {isVictory ? 'Victoria Total: Hegemonía Global' : defeatInfo.title}
          </h2>
        </div>

        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {isVictory
            ? `${state.totalPartyName ?? 'El Partido Total'} ha consolidado el control de ${calculateGlobalInfluence(state).toFixed(1)}% de la influencia mundial en ${state.day} días.`
            : defeatInfo.detail}
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono tabular-nums text-xs">
          {[
            { label: 'Días simulados', val: `${state.day}d` },
            { label: 'Acto alcanzado', val: `Acto ${state.act}` },
            { label: 'Pico de voto Acto I', val: `${state.stats.peakVoteShare.toFixed(1)}%` },
            { label: 'Nodos activados', val: `${state.stats.totalNodesUnlocked}` },
            { label: 'Eventos resueltos', val: `${state.stats.totalEventsResolved}` },
            { label: 'Burbujas recogidas', val: `${state.stats.totalBubblesCollected}` },
            { label: 'Cismas sufridos', val: `${state.stats.schismsTriggered}` },
            { label: 'Marca Blanca', val: `${state.stats.clandestineActivations}` },
            { label: 'Victorias históricas', val: `${meta.act2Wins}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 p-2.5"
            >
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {stat.label}
              </p>
              <p className="mt-0.5 text-sm font-bold text-neutral-950 dark:text-neutral-100">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[44px] px-4 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Exportar resumen JSON
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] px-5 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nueva Campaña</span>
          </button>
        </div>
      </div>
    </div>
  );
};
