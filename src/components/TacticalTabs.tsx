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
  hideTabBar?: boolean;
  useThinScrollbar?: boolean;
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
  hideTabBar = false,
  useThinScrollbar = false,
}) => {
  const [selectedBranch, setSelectedBranch] = useState<TechBranch>('media');

  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);

  // Suspicion uncertainty band (±8%)
  const jitterOffset = Math.round((state.suspicionJitterSeed - 0.5) * 8);
  const estLow = Math.max(0, Math.round(state.suspicion - 8 + jitterOffset));
  const estHigh = Math.min(100, Math.round(state.suspicion + 8 + jitterOffset));

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Optional Segmented Control Tab Bar */}
      {!hideTabBar && (
        <div
          role="tablist"
          aria-label="Secciones operativas"
          className="grid grid-cols-4 gap-1 p-2 border-b border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-container-low)] shrink-0"
        >
          {[
            { id: 'tech' as SidebarTab, label: 'Árbol', keyHint: '1' },
            {
              id: 'parties' as SidebarTab,
              label: state.act === 1 ? 'Partidos' : 'Bloques',
              keyHint: '2',
            },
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
                className={`min-h-[44px] px-2 rounded-full text-xs font-semibold md-transition whitespace-nowrap flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                  isActive
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab Body */}
      <div
        className={`flex-1 overflow-y-auto p-4 space-y-4 ${
          useThinScrollbar ? 'md-scrollbar' : 'native-scroll'
        }`}
      >
        {activeTab === 'tech' && (
          <div className="space-y-3.5">
            {/* Branch Filter Pills */}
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
                    className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium border md-transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      active
                        ? 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] border-[var(--md-tertiary)] font-semibold'
                        : 'bg-[var(--md-surface-container-low)] border-[var(--md-outline-variant)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]'
                    } disabled:opacity-40`}
                  >
                    {TECH_BRANCH_META[branch].shortLabel}
                  </button>
                );
              })}
            </div>

            <p className="text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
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
                    className={`rounded-2xl border p-3.5 md-transition ${
                      isUnlocked
                        ? 'border-[var(--md-success)]/40 bg-[var(--md-success-container)]/50'
                        : 'border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--md-on-surface)]">
                          {node.name}
                        </h3>
                        <p className="text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)] mt-0.5">
                          {node.cost} CP
                          {node.isIllegal
                            ? ` · Ilegal (+${node.suspicionGain} Sospecha)`
                            : ' · Vía Legal'}
                        </p>
                      </div>

                      {isUnlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--md-success)] shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Activo
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!check.ok}
                          onClick={() => onUnlockTech(node.id)}
                          className="min-h-[44px] px-4 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-semibold disabled:opacity-35 hover:opacity-90 md-transition shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
                        >
                          Activar ({node.cost})
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
                      {node.description}
                    </p>

                    {!isUnlocked && !check.ok && check.reason && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[var(--md-warning)] font-medium">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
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
                <div className="rounded-[24px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--md-on-surface)]">
                      Vector Ideológico 6D · {playerParty.shortName}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-semibold text-[var(--md-tertiary)]">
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
                      <div className="flex justify-between text-[11px] text-[var(--md-on-surface-variant)]">
                        <span>{axis.left}</span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--md-on-surface)]">
                          {axis.label}: {axis.val > 0 ? `+${axis.val}` : axis.val}
                        </span>
                        <span>{axis.right}</span>
                      </div>
                      <div className="relative h-2 rounded-full bg-[var(--md-surface-container-highest)]">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[var(--md-tertiary)] border-2 border-[var(--md-surface-container-lowest)]"
                          style={{ left: `calc(${(axis.val + 100) / 2}% - 6px)` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {state.act === 1 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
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
                        className={`rounded-2xl border p-3.5 ${
                          p.isPlayer
                            ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)]/35'
                            : 'border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: p.color }}
                            />
                            <span className="text-xs font-semibold text-[var(--md-on-surface)] truncate">
                              {p.shortName} · {p.name}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-bold text-[var(--md-on-surface)] shrink-0">
                            {p.voteShare.toFixed(1)}%
                          </span>
                        </div>
                        {p.leaderName && !p.isAbstention && (
                          <p className="mt-1 text-[11px] text-[var(--md-on-surface-variant)] truncate">
                            Líder: {p.leaderName}
                          </p>
                        )}
                        <div className="mt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                          <span>Suelo fiel: {p.loyaltyFloor.toFixed(1)}%</span>
                          <span>
                            {seatInfo ? `${seatInfo.seats} esc.` : 'Sin esc.'}
                            {dist !== null ? ` · Dist. ${dist}` : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                  Bloques Geopolíticos ({state.worldBlocs.filter((b) => b.isControlled).length}/20 controlados)
                </h3>
                {[...state.worldBlocs]
                  .sort((a, b) => b.playerInfluence - a.playerInfluence)
                  .map((b) => (
                    <div
                      key={b.id}
                      className={`rounded-2xl border p-3.5 ${
                        b.isControlled
                          ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)]/35'
                          : 'border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--md-on-surface)]">
                          {b.isHQ ? `HQ · ${b.name}` : b.name}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-bold text-[var(--md-on-surface)]">
                          {b.playerInfluence.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--md-on-surface-variant)] font-mono tabular-nums">
                        {b.regionGroup} · Peso {b.populationWeight}% · Estab. {b.democraticStability}%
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
            <div className="rounded-[24px] border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--md-on-surface)]">
                  <EyeOff className="w-4 h-4 text-[var(--md-tertiary)]" />
                  Rastro Oculto / Sospecha
                </span>
                <span className="font-mono tabular-nums text-xs font-semibold text-[var(--md-on-surface)]">
                  Est. {estLow}%–{estHigh}%
                </span>
              </div>
              <div className="relative h-3 w-full rounded-full bg-[var(--md-surface-container-highest)] overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-[var(--md-warning)]/30"
                  style={{ left: `${estLow}%`, width: `${Math.max(4, estHigh - estLow)}%` }}
                />
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    state.suspicion >= 75
                      ? 'bg-[var(--md-error)]'
                      : 'bg-[var(--md-warning)]'
                  }`}
                  style={{ width: `${state.suspicion}%` }}
                />
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--md-on-surface-variant)]">
                Al 100% estalla Macrocausa Judicial e ilegalización. Con CP y cohesión suficientes podrás activar Marca Blanca.
              </p>
            </div>

            {state.clandestine.active && (
              <div className="rounded-2xl border border-[var(--md-error)]/50 bg-[var(--md-error-container)] p-3.5 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--md-on-error-container)]">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Modo Clandestinidad: {state.clandestine.shellName}
                </p>
                <p className="text-xs font-mono tabular-nums text-[var(--md-on-error-container)]">
                  Reconstitución en {state.clandestine.daysRemaining}d ({state.clandestine.recoveryProgress.toFixed(0)}%)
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
                    className="rounded-2xl border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--md-on-surface)]">
                          {action.name}
                        </h3>
                        <p className="text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)] mt-0.5">
                          {action.category === 'illegal' ? 'Operación Negra' : 'Encubrimiento'} · {action.costCp} CP
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onCovertAction(action.id)}
                        className="min-h-[44px] px-4 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-xs font-semibold disabled:opacity-35 hover:opacity-90 md-transition shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
                      >
                        {cooldownLeft > 0 ? `${cooldownLeft}d` : 'Ejecutar'}
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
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
              <h3 className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                Bitácora Táctica
              </h3>
              <button
                type="button"
                onClick={onOpenSaveModal}
                className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--md-surface-container-high)] md-transition whitespace-nowrap"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>

            <div className="space-y-2">
              {state.logs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                    <span>
                      Día {entry.day} · Acto {entry.act}
                    </span>
                    {entry.kind === 'crisis' && (
                      <span className="inline-flex items-center gap-1 text-[var(--md-error)] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Crisis
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[var(--md-on-surface)]">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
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
