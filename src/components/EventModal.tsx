import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { evaluateIdeologyShiftImpact } from '../engine/ideologyMath';
import { ActiveEventState, IdeologyVector } from '../types/game';

interface EventModalProps {
  activeEvent: ActiveEventState | null;
  politicalCapital: number;
  playerIdeology?: IdeologyVector;
  onSelectOption: (optionId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  activeEvent,
  politicalCapital,
  playerIdeology,
  onSelectOption,
}) => {
  if (!activeEvent) return null;
  const { event, remainingSeconds } = activeEvent;
  const isCrisis = event.tier === 'crisis';
  const totalSec = event.timerSeconds ?? 15;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto tactical-scroll rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-mono tabular-nums font-semibold text-neutral-500 dark:text-neutral-400">
              {isCrisis ? (
                <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Evento de Crisis · Decisión inmediata
                </span>
              ) : event.tier === 'medium' ? (
                'Dilema Estratégico'
              ) : (
                'Coyuntura Política'
              )}
            </p>
            <h2
              id="event-modal-title"
              className="text-lg font-bold text-neutral-950 dark:text-neutral-100"
            >
              {event.title}
            </h2>
          </div>

          {remainingSeconds !== null && (
            <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold text-red-600 dark:text-red-400 shrink-0">
              <Clock className="w-4 h-4" />
              <span>{remainingSeconds}s</span>
            </div>
          )}
        </div>

        {remainingSeconds !== null && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-red-600 transition-all duration-500"
              style={{ width: `${(remainingSeconds / totalSec) * 100}%` }}
            />
          </div>
        )}

        <p className="mt-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {event.description}
        </p>

        <div className="mt-5 space-y-2.5">
          {event.options.map((opt) => {
            const cost = opt.costCp ?? 0;
            const canAfford = politicalCapital >= cost;
            const coherence =
              playerIdeology && opt.effects.ideologyShift
                ? evaluateIdeologyShiftImpact(playerIdeology, opt.effects.ideologyShift)
                : null;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={!canAfford}
                onClick={() => onSelectOption(opt.id)}
                className="w-full min-h-[48px] text-left rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 p-3.5 hover:border-neutral-900 dark:hover:border-neutral-200 transition-colors disabled:opacity-45"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
                    {opt.label}
                  </span>
                  {cost > 0 && (
                    <span className="font-mono tabular-nums text-xs font-semibold text-neutral-700 dark:text-neutral-300 shrink-0">
                      -{cost} CP
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                  {opt.summary}
                </p>
                {(coherence?.verdict === 'contradiction' ||
                  coherence?.verdict === 'coherent' ||
                  opt.riskPercent !== undefined) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                    {coherence?.verdict === 'contradiction' && (
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        ⚠ Bandazo en {coherence.contradictionAxes.join('/')} ({coherence.cohesionDelta}% Cohesión, {coherence.voteDelta}% voto)
                      </span>
                    )}
                    {coherence?.verdict === 'coherent' && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        ✓ Coherencia programática (+0.45% voto, +3% Cohesión)
                      </span>
                    )}
                    {opt.riskPercent !== undefined && (
                      <span className="text-red-600 dark:text-red-400">
                        Riesgo de fallo: {opt.riskPercent}%
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
