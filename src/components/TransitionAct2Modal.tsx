import React, { useState } from 'react';
import { Crown } from 'lucide-react';
import { DoctrineId, GameState, RegimeChoiceId } from '../types/game';

interface TransitionAct2ModalProps {
  state: GameState;
  onConfirm: (
    totalPartyName: string,
    doctrine: DoctrineId,
    regimeChoice: RegimeChoiceId
  ) => void;
}

const DOCTRINES: Array<{ id: DoctrineId; name: string; bonus: string }> = [
  {
    id: 'technocratic_international',
    name: 'Internacional Tecnocrática',
    bonus: '+20% generación de Capital Político global.',
  },
  {
    id: 'sovereign_front',
    name: 'Frente Soberanista',
    bonus: '-14% velocidad de avance de La Cura Democrática.',
  },
  {
    id: 'populist_bloc',
    name: 'Bloque Populista',
    bonus: '+20% ritmo de expansión en bloques extranjeros.',
  },
  {
    id: 'ecosocial_vanguard',
    name: 'Vanguardia Ecosocial',
    bonus: '+12% expansión exterior y mejor equilibrio en regiones urbanas.',
  },
];

const REGIMES: Array<{ id: RegimeChoiceId; name: string; summary: string }> = [
  {
    id: 'absorb_defeated',
    name: 'Absorber partidos derrotados',
    summary: '+12 Estabilidad inicial del HQ, pero -22% Cohesión Interna.',
  },
  {
    id: 'ban_opposition',
    name: 'Ilegalizar oposición',
    summary: '+16 Estabilidad HQ y +35 CP inmediatos, pero +26 Alerta Internacional.',
  },
  {
    id: 'tutelary_democracy',
    name: 'Democracia tutelada',
    summary: '-8 Alerta inicial y menor presión exterior, pero la oposición conserva base.',
  },
];

export const TransitionAct2Modal: React.FC<TransitionAct2ModalProps> = ({
  state,
  onConfirm,
}) => {
  const player = state.parties.find((p) => p.id === state.playerPartyId);
  const [totalName, setTotalName] = useState(
    `${player?.name ?? 'Frente'} · Partido Total`
  );
  const [doctrine, setDoctrine] = useState<DoctrineId>('populist_bloc');
  const [regime, setRegime] = useState<RegimeChoiceId>('tutelary_democracy');

  if (state.screen !== 'TRANSITION_ACT2') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-t-[28px] sm:rounded-[28px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-6 pb-8 sm:pb-6 shadow-2xl max-h-[92dvh] overflow-y-auto native-scroll">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)] mx-auto mb-4" />

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-warning)]">
          <Crown className="w-4 h-4 shrink-0" />
          <span>Evento Bisagra · Victoria en el Acto I ({state.countryName})</span>
        </div>
        <h2 className="mt-1.5 text-xl font-bold text-[var(--md-on-surface)]">
          La Refundación: «Partido Total»
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
          Has conquistado el gobierno nacional. Ahora {state.countryName} pasa a ser tu Cuartel General (HQ) para iniciar el Acto II: Hegemonía Mundial.
        </p>

        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="total-party-name"
              className="block text-xs font-bold text-[var(--md-on-surface)] mb-1.5"
            >
              Nombre del Proyecto Global
            </label>
            <input
              id="total-party-name"
              type="text"
              value={totalName}
              onChange={(e) => setTotalName(e.target.value)}
              className="w-full min-h-[48px] rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-lowest)] px-4 text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
            />
          </div>

          <div>
            <p className="text-xs font-bold text-[var(--md-on-surface)] mb-2">
              1. Elige Doctrina Global
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DOCTRINES.map((d) => {
                const active = doctrine === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDoctrine(d.id)}
                    className={`min-h-[52px] text-left rounded-2xl border p-3.5 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      active
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                        : 'border-[var(--md-outline-variant)]/80 bg-[var(--md-surface-container-lowest)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <p className="text-xs font-bold">{d.name}</p>
                    <p className="mt-1 text-[11px] opacity-85">{d.bonus}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[var(--md-on-surface)] mb-2">
              2. Decisión de Régimen con la Oposición
            </p>
            <div className="space-y-2">
              {REGIMES.map((r) => {
                const active = regime === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRegime(r.id)}
                    className={`w-full min-h-[52px] text-left rounded-2xl border p-3.5 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      active
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                        : 'border-[var(--md-outline-variant)]/80 bg-[var(--md-surface-container-lowest)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <p className="text-xs font-bold">{r.name}</p>
                    <p className="mt-1 text-[11px] font-mono opacity-85">
                      {r.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => onConfirm(totalName, doctrine, regime)}
            className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-sm font-bold hover:opacity-90 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            Iniciar Acto II: Hegemonía Mundial
          </button>
        </div>
      </div>
    </div>
  );
};
