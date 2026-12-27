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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl rounded-t-[28px] sm:rounded-[28px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-6 pb-8 sm:pb-6 shadow-2xl max-h-[90dvh] overflow-y-auto native-scroll">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)] mx-auto mb-4" />

        <div className="flex items-center gap-3">
          {isVictory ? (
            <span className="w-11 h-11 rounded-2xl bg-[var(--md-success-container)] text-[var(--md-on-success-container)] flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </span>
          ) : (
            <span className="w-11 h-11 rounded-2xl bg-[var(--md-error-container)] text-[var(--md-on-error-container)] flex items-center justify-center shrink-0">
              <ShieldX className="w-6 h-6" />
            </span>
          )}
          <h2 className="text-xl font-bold text-[var(--md-on-surface)]">
            {isVictory ? 'Victoria Total: Hegemonía Global' : defeatInfo.title}
          </h2>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
          {isVictory
            ? `${state.totalPartyName ?? 'El Partido Total'} ha consolidado el control de ${calculateGlobalInfluence(state).toFixed(1)}% de la influencia mundial en ${state.day} días.`
            : defeatInfo.detail}
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono tabular-nums text-xs">
          {[
            { label: 'Días simulados', val: `${state.day}d` },
            { label: 'Acto alcanzado', val: `Acto ${state.act}` },
            { label: 'Pico voto Acto I', val: `${state.stats.peakVoteShare.toFixed(1)}%` },
            { label: 'Nodos activados', val: `${state.stats.totalNodesUnlocked}` },
            { label: 'Eventos resueltos', val: `${state.stats.totalEventsResolved}` },
            { label: 'Burbujas recogidas', val: `${state.stats.totalBubblesCollected}` },
            { label: 'Cismas sufridos', val: `${state.stats.schismsTriggered}` },
            { label: 'Marca Blanca', val: `${state.stats.clandestineActivations}` },
            { label: 'Victorias históricas', val: `${meta.act2Wins}` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-container-lowest)] p-3"
            >
              <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                {stat.label}
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--md-on-surface)]">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] md-transition"
          >
            Exportar resumen JSON
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] px-5 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-bold inline-flex items-center gap-2 hover:opacity-90 md-transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nueva Campaña</span>
          </button>
        </div>
      </div>
    </div>
  );
};
