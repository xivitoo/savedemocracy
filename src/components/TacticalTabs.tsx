import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileJson,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { COVERT_ACTIONS } from '../data/covertActions';
import { ALL_TECH_NODES, TECH_BRANCH_META } from '../data/tech/techRegistry';
import { calculateGlobalInfluence } from '../engine/eventEngine';
import { getFullIdeologyVector, weightedIdeologyDistance } from '../engine/ideologyMath';
import { canUnlockTechNode } from '../engine/tickEngine';
import { GameState, SidebarTab, TechBranch } from '../types/game';

interface TacticalTabsProps {
  state: GameState;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onUnlockTech: (nodeId: string) => void;
  onCovertAction: (actionId: string) => void;
  onOpenSaveModal: () => void;
}

const BRANCH_ORDER: TechBranch[] = [
  'media',
  'discourse',
  'apparatus',
  'territorial',
  'digital',
  'covert',
  'global',
];

export const TacticalTabs: React.FC<TacticalTabsProps> = ({
  state,
  activeTab,
  onTabChange,
  onUnlockTech,
  onCovertAction,
  onOpenSaveModal,
}) => {
  const [selectedBranch, setSelectedBranch] = useState<TechBranch>('media');

  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);

  // Suspicion uncertainty band (±8%)
  const jitterOffset = Math.round((state.suspicionJitterSeed - 0.5) * 8);
  const estLow = Math.max(0, Math.round(state.suspicion - 8 + jitterOffset));
  const estHigh = Math.min(100, Math.round(state.suspicion + 8 + jitterOffset));

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Secciones operativas"
        className="grid grid-cols-4 gap-1 p-1.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-100/70 dark:bg-neutral-950/60 shrink-0"
      >
        {[
          { id: 'tech' as SidebarTab, label: 'Árbol', keyHint: '1' },
          { id: 'parties' as SidebarTab, label: state.act === 1 ? 'Partidos' : 'Bloques', keyHint: '2' },
          { id: 'covert' as SidebarTab, label: 'Cloacas', keyHint: '3' },
          { id: 'log' as SidebarTab, label: 'Registro', keyHint: '4' },
        ].map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(t.id)}
              className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
                isActive
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100'
              }`}
            >
              <span>{t.label}</span>
              <span className="hidden lg:inline font-mono text-[10px] opacity-55">
                [{t.keyHint}]
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto tactical-scroll p-4 space-y-4">
        {activeTab === 'tech' && (
          <div className="space-y-3">
            {/* Branch Filter */}
            <div className="flex flex-wrap gap-1.5">
              {BRANCH_ORDER.map((branch) => {
                const lockedGlobal = branch === 'global' && state.act === 1;
                const active = selectedBranch === branch;
                return (
                  <button
                    key={branch}
                    type="button"
                    disabled={lockedGlobal}
                    onClick={() => setSelectedBranch(branch)}
                    className={`min-h-[44px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
                        : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    } disabled:opacity-40`}
                  >
                    {TECH_BRANCH_META[branch].shortLabel}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {TECH_BRANCH_META[selectedBranch].description}
            </p>

            {/* Nodes */}
            <div className="space-y-2.5">
              {ALL_TECH_NODES.filter((n) => n.branch === selectedBranch).map((node) => {
                const isUnlocked = state.unlockedTechIds.includes(node.id);
                const check = canUnlockTechNode(state, node);

                return (
                  <div
                    key={node.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      isUnlocked
                        ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
                          {node.name}
                        </h3>
                        <p className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400 mt-0.5">
                          Coste: {node.cost} CP
                          {node.isIllegal ? ` · Ilegal (+${node.suspicionGain} Sospecha)` : ' · Vía Legal'}
                        </p>
                      </div>

                      {isUnlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Activo
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!check.ok}
                          onClick={() => onUnlockTech(node.id)}
                          className="min-h-[44px] px-3.5 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold disabled:opacity-35 hover:opacity-90 shrink-0 whitespace-nowrap"
                        >
                          Activar ({node.cost})
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {node.description}
                    </p>

                    {!isUnlocked && !check.ok && check.reason && (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>{check.reason}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'parties' && (
          <div className="space-y-4">
            {/* Player 6D Ideology Vector */}
            {playerParty && (() => {
              const fullVec = getFullIdeologyVector(playerParty.ideology);
              return (
                <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                      Vector Ideológico 6D · {playerParty.shortName}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                      {state.act === 1
                        ? `${playerParty.voteShare.toFixed(1)}% voto`
                        : `${calculateGlobalInfluence(state).toFixed(1)}% global`}
                    </span>
                  </div>

                  {[
                    {
                      label: 'Económico',
                      left: 'Estatal',
                      right: 'Mercado',
                      val: fullVec.economic,
                    },
                    {
                      label: 'Social',
                      left: 'Progresista',
                      right: 'Conservador',
                      val: fullVec.social,
                    },
                    {
                      label: 'Soberanía',
                      left: 'Federal/Global',
                      right: 'Nacional/Central',
                      val: fullVec.sovereignty,
                    },
                    {
                      label: 'Ecología',
                      left: 'Productivista',
                      right: 'Transición Verde',
                      val: fullVec.ecology,
                    },
                    {
                      label: 'Institucional',
                      left: 'Asambleario',
                      right: 'Tecnocracia',
                      val: fullVec.institutional,
                    },
                    {
                      label: 'Tecnología',
                      left: 'Analógico',
                      right: 'Aceleracionismo IA',
                      val: fullVec.technology,
                    },
                  ].map((axis) => (
                    <div key={axis.label} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-neutral-600 dark:text-neutral-400">
                        <span>{axis.left}</span>
                        <span className="font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100">
                          {axis.label}: {axis.val > 0 ? `+${axis.val}` : axis.val}
                        </span>
                        <span>{axis.right}</span>
                      </div>
                      <div className="relative h-2 rounded-full bg-neutral-200 dark:bg-neutral-700">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-neutral-950 dark:bg-white border border-white dark:border-neutral-900"
                          style={{ left: `calc(${(axis.val + 100) / 2}% - 5px)` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {state.act === 1 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Intención de voto y distancia ideológica
                </h3>
                {[...state.parties]
                  .sort((a, b) => b.voteShare - a.voteShare)
                  .map((p) => {
                    const seatInfo = state.seatAllocation.find((s) => s.partyId === p.id);
                    const dist =
                      playerParty && !p.isPlayer && !p.isAbstention
                        ? Math.round(weightedIdeologyDistance(playerParty.ideology, p.ideology))
                        : null;
                    return (
                      <div
                        key={p.id}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: p.color }}
                            />
                            <span className="text-xs font-semibold text-neutral-950 dark:text-neutral-100 truncate">
                              {p.shortName} · {p.name}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-neutral-950 dark:text-neutral-100 shrink-0">
                            {p.voteShare.toFixed(1)}%
                          </span>
                        </div>
                        {p.leaderName && !p.isAbstention && (
                          <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-300 truncate">
                            Líder: {p.leaderName}
                          </p>
                        )}
                        <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                          <span>Suelo fiel: {p.loyaltyFloor.toFixed(1)}%</span>
                          <span>
                            {seatInfo ? `${seatInfo.seats} escaños` : 'Sin escaños'}
                            {dist !== null ? ` · Dist. ${dist}` : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Bloques Geopolíticos ({state.worldBlocs.filter((b) => b.isControlled).length}/20 controlados)
                </h3>
                {[...state.worldBlocs]
                  .sort((a, b) => b.playerInfluence - a.playerInfluence)
                  .map((b) => (
                    <div
                      key={b.id}
                      className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                          {b.isHQ ? `HQ · ${b.name}` : b.name}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold">
                          {b.playerInfluence.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                        {b.regionGroup} · Peso {b.populationWeight}% · Estabilidad {b.democraticStability}%
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'covert' && (
          <div className="space-y-4">
            {/* Suspicion Meter with Uncertainty Band */}
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                  <EyeOff className="w-4 h-4" />
                  Rastro Oculto / Sospecha Legal
                </span>
                <span className="font-mono tabular-nums text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  Est. {estLow}%–{estHigh}%
                </span>
              </div>
              <div className="relative h-3 w-full rounded-md bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                {/* Uncertainty band */}
                <div
                  className="absolute top-0 bottom-0 bg-amber-500/35"
                  style={{ left: `${estLow}%`, width: `${Math.max(4, estHigh - estLow)}%` }}
                />
                <div
                  className={`h-full transition-all duration-200 ${
                    state.suspicion >= 75 ? 'bg-red-600' : 'bg-amber-600'
                  }`}
                  style={{ width: `${state.suspicion}%` }}
                />
              </div>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                Al 100% estalla Macrocausa Judicial e ilegalización. Si tienes CP y cohesión suficientes podrás activar Marca Blanca.
              </p>
            </div>

            {state.clandestine.active && (
              <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 dark:text-red-300">
                  <ShieldAlert className="w-4 h-4" />
                  Modo Clandestinidad Activo: {state.clandestine.shellName}
                </p>
                <p className="text-xs font-mono tabular-nums text-red-700 dark:text-red-400">
                  Reconstitución legal en {state.clandestine.daysRemaining} días ({state.clandestine.recoveryProgress.toFixed(0)}%)
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {COVERT_ACTIONS.filter((a) => !a.minAct || a.minAct <= state.act).map((action) => {
                const lastUsed = state.covertCooldowns[action.id];
                const cooldownLeft =
                  lastUsed !== undefined
                    ? Math.max(0, action.cooldownDays - (state.day - lastUsed))
                    : 0;
                const canAfford = state.politicalCapital >= action.costCp;
                const disabled = cooldownLeft > 0 || !canAfford;

                return (
                  <div
                    key={action.id}
                    className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
                          {action.name}
                        </h3>
                        <p className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                          {action.category === 'illegal' ? 'Operación Negra' : 'Encubrimiento'} · Coste {action.costCp} CP
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onCovertAction(action.id)}
                        className="min-h-[44px] px-3 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold disabled:opacity-35 hover:opacity-90 shrink-0 whitespace-nowrap"
                      >
                        {cooldownLeft > 0 ? `${cooldownLeft}d` : 'Ejecutar'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                      {action.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'log' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Bitácora Táctica
              </h3>
              <button
                type="button"
                onClick={onOpenSaveModal}
                className="min-h-[44px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Exportar / Importar JSON</span>
              </button>
            </div>

            <div className="space-y-2">
              {state.logs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    <span>
                      Día {entry.day} · Acto {entry.act}
                    </span>
                    {entry.kind === 'crisis' && (
                      <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                        <AlertTriangle className="w-3 h-3" />
                        Crisis
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                    {entry.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
