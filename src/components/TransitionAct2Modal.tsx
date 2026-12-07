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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-2xl rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-2xl max-h-[92dvh] overflow-y-auto tactical-scroll">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <Crown className="w-4 h-4" />
          <span>Evento Bisagra · Victoria en el Acto I ({state.countryName})</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-neutral-950 dark:text-neutral-100">
          La Refundación: «Partido Total»
        </h2>
        <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
          Has conquistado el gobierno nacional. Ahora {state.countryName} pasa a ser tu Cuartel General (HQ) para iniciar el Acto II: Hegemonía Mundial.
        </p>

        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="total-party-name"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5"
            >
              Nombre del Proyecto Global
            </label>
            <input
              id="total-party-name"
              type="text"
              value={totalName}
              onChange={(e) => setTotalName(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 text-sm text-neutral-950 dark:text-neutral-100"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              1. Elige Doctrina Global
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DOCTRINES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDoctrine(d.id)}
                  className={`min-h-[48px] text-left rounded-lg border p-3 transition-colors ${
                    doctrine === d.id
                      ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <p className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                    {d.name}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                    {d.bonus}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              2. Decisión de Régimen con la Oposición
            </p>
            <div className="space-y-2">
              {REGIMES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegime(r.id)}
                  className={`w-full min-h-[48px] text-left rounded-lg border p-3 transition-colors ${
                    regime === r.id
                      ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <p className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                    {r.name}
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                    {r.summary}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => onConfirm(totalName, doctrine, regime)}
            className="min-h-[48px] px-6 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-sm font-semibold hover:opacity-90"
          >
            Iniciar Acto II: Hegemonía Mundial
          </button>
        </div>
      </div>
    </div>
  );
};
