import React from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[88dvh] overflow-y-auto native-scroll rounded-t-[28px] sm:rounded-[28px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-6 pb-8 sm:pb-6 shadow-2xl">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)] mx-auto mb-4" />

        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-mono tabular-nums font-semibold text-[var(--md-on-surface-variant)]">
              {isCrisis ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--md-error)]">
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
              className="text-lg font-bold text-[var(--md-on-surface)]"
            >
              {event.title}
            </h2>
          </div>

          {remainingSeconds !== null && (
            <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold text-[var(--md-error)] shrink-0">
              <Clock className="w-4 h-4" />
              <span>{remainingSeconds}s</span>
            </div>
          )}
        </div>

        {remainingSeconds !== null && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--md-error)] transition-all duration-500"
              style={{ width: `${(remainingSeconds / totalSec) * 100}%` }}
            />
          </div>
        )}

        <p className="mt-4 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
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
                className="w-full min-h-[52px] text-left rounded-2xl border border-[var(--md-outline-variant)]/80 bg-[var(--md-surface-container-lowest)] p-4 hover:border-[var(--md-tertiary)] hover:bg-[var(--md-tertiary-container)]/35 md-transition disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--md-on-surface)]">
                    {opt.label}
                  </span>
                  {cost > 0 && (
                    <span className="font-mono tabular-nums text-xs font-semibold text-[var(--md-tertiary)] shrink-0">
                      -{cost} CP
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                  {opt.summary}
                </p>
                {(coherence?.verdict === 'contradiction' ||
                  coherence?.verdict === 'coherent' ||
                  opt.riskPercent !== undefined) && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
                    {coherence?.verdict === 'contradiction' && (
                      <span className="inline-flex items-center gap-1 text-[var(--md-warning)] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Bandazo en {coherence.contradictionAxes.join('/')} ({coherence.cohesionDelta}% Cohesión, {coherence.voteDelta}% voto)
                      </span>
                    )}
                    {coherence?.verdict === 'coherent' && (
                      <span className="inline-flex items-center gap-1 text-[var(--md-success)] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Coherencia programática (+0.45% voto, +3% Cohesión)
                      </span>
                    )}
                    {opt.riskPercent !== undefined && (
                      <span className="text-[var(--md-error)] font-medium">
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
