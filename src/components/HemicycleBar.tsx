import React from 'react';
import { calculateGlobalInfluence } from '../engine/eventEngine';
import { GameState } from '../types/game';

interface HemicycleBarProps {
  state: GameState;
}

export const HemicycleBar: React.FC<HemicycleBarProps> = ({ state }) => {
  if (state.act === 1) {
    const playerSeats =
      state.seatAllocation.find((s) => s.isPlayer)?.seats ?? 0;
    const daysToElection = Math.max(0, state.nextElectionDay - state.day);

    return (
      <div className="border-t border-[var(--md-outline-variant)]/70 md-bar-glass px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[var(--md-on-surface)]">
            <span className="font-semibold">{state.parliamentName}</span>
            <span aria-hidden="true" className="text-[var(--md-outline)]">·</span>
            <span className="font-mono tabular-nums font-semibold text-[var(--md-tertiary)]">
              {playerSeats}/{state.totalSeats} escaños
            </span>
            <span aria-hidden="true" className="text-[var(--md-outline)]">·</span>
            <span className="text-[var(--md-on-surface-variant)] font-mono tabular-nums">
              Mayoría {state.majoritySeats} (Umbral {state.electoralThreshold.toFixed(1)}%)
            </span>
          </div>
          <div className="font-mono tabular-nums text-[var(--md-on-surface-variant)]">
            Ciclo {state.electionCycleIndex}/{state.maxElectionCycles} · {daysToElection}d
          </div>
        </div>

        {/* D'Hondt Proportional Seat Bar */}
        <div
          className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--md-surface-container-highest)] flex"
          role="img"
          aria-label={`Reparto D'Hondt: ${playerSeats} de ${state.totalSeats} escaños`}
        >
          {state.seatAllocation.map((entry) => {
            if (entry.seats <= 0) return null;
            const widthPct = (entry.seats / state.totalSeats) * 100;
            return (
              <div
                key={entry.partyId}
                style={{ width: `${widthPct}%`, backgroundColor: entry.color }}
                title={`${entry.shortName}: ${entry.seats} escaños (${entry.voteShare}%)`}
                className="h-full border-r border-[var(--md-surface)]/40 transition-all duration-200"
              />
            );
          })}
          {/* Majority line */}
          <div
            style={{ left: `${(state.majoritySeats / state.totalSeats) * 100}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--md-on-surface)]"
            title={`Mayoría absoluta: ${state.majoritySeats} escaños`}
          />
        </div>

        {/* Compact legend */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--md-on-surface-variant)]">
          {state.seatAllocation.slice(0, 6).map((entry) => (
            <span key={entry.partyId} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className={entry.isPlayer ? 'font-bold text-[var(--md-on-surface)]' : ''}>
                {entry.shortName} {entry.seats}
              </span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  // ACT II: Global Influence & Cure Progress Bar
  const globalInf = calculateGlobalInfluence(state);
  const controlledBlocs = state.worldBlocs.filter((b) => b.isControlled).length;

  return (
    <div className="border-t border-[var(--md-outline-variant)]/70 md-bar-glass px-4 py-2.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-[var(--md-on-surface)]">
              Hegemonía Global (80% o 17/20)
            </span>
            <span className="font-mono tabular-nums font-semibold text-[var(--md-tertiary)]">
              {globalInf.toFixed(1)}% · {controlledBlocs}/20
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--md-tertiary)] transition-all duration-200"
              style={{ width: `${Math.min(100, (globalInf / 80) * 100)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-[var(--md-on-surface)]">
              Estabilidad del HQ ({state.countryName})
            </span>
            <span className="font-mono tabular-nums font-semibold text-[var(--md-on-surface)]">
              {Math.round(state.hqStability)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                state.hqStability < 30 ? 'bg-[var(--md-error)]' : 'bg-[var(--md-success)]'
              }`}
              style={{ width: `${state.hqStability}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-[var(--md-on-surface)]">
              La Cura Democrática
            </span>
            <span className="font-mono tabular-nums font-semibold text-[var(--md-error)]">
              {state.globalCureProgress.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--md-error)] transition-all duration-200"
              style={{ width: `${state.globalCureProgress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
