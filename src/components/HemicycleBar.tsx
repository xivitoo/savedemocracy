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
      <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
          <div className="flex items-center gap-2 text-neutral-800 dark:text-neutral-200">
            <span className="font-semibold">{state.parliamentName}</span>
            <span aria-hidden="true" className="text-neutral-400">·</span>
            <span className="font-mono tabular-nums">
              {playerSeats}/{state.totalSeats} escaños
            </span>
            <span aria-hidden="true" className="text-neutral-400">·</span>
            <span className="text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
              Mayoría {state.majoritySeats} (Umbral {state.electoralThreshold.toFixed(1)}%)
            </span>
          </div>
          <div className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
            Ciclo {state.electionCycleIndex}/{state.maxElectionCycles} · Elecciones en {daysToElection}d
          </div>
        </div>

        {/* D'Hondt Proportional Seat Bar */}
        <div
          className="relative h-3.5 w-full overflow-hidden rounded-md bg-neutral-200 dark:bg-neutral-800 flex"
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
                className="h-full border-r border-white/25 dark:border-black/25 transition-all duration-200"
              />
            );
          })}
          {/* Majority line */}
          <div
            style={{ left: `${(state.majoritySeats / state.totalSeats) * 100}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-neutral-950 dark:bg-white"
            title={`Mayoría absoluta: ${state.majoritySeats} escaños`}
          />
        </div>

        {/* Compact legend */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
          {state.seatAllocation.slice(0, 6).map((entry) => (
            <span key={entry.partyId} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span
                className="inline-block w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className={entry.isPlayer ? 'font-semibold text-neutral-950 dark:text-neutral-100' : ''}>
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
    <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm px-4 py-2.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Hegemonía Global (Meta 80% o 17/20)
            </span>
            <span className="font-mono tabular-nums font-semibold">
              {globalInf.toFixed(1)}% · {controlledBlocs}/20
            </span>
          </div>
          <div className="h-2.5 w-full rounded-md bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-neutral-950 dark:bg-neutral-100 transition-all duration-200"
              style={{ width: `${Math.min(100, (globalInf / 80) * 100)}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Estabilidad del HQ ({state.countryName})
            </span>
            <span className="font-mono tabular-nums font-semibold">
              {Math.round(state.hqStability)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-md bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                state.hqStability < 30 ? 'bg-red-600' : 'bg-emerald-600'
              }`}
              style={{ width: `${state.hqStability}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              Coalición: La Cura Democrática
            </span>
            <span className="font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
              {state.globalCureProgress.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-md bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-red-600 transition-all duration-200"
              style={{ width: `${state.globalCureProgress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
