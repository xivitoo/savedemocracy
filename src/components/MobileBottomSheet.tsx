import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  EyeOff,
  GitBranch,
  ScrollText,
  Users,
  X,
} from 'lucide-react';
import { GameState, SidebarTab } from '../types/game';
import { KofiFooterButton } from './KofiSupport';
import { PwaInstallButton } from './PwaControls';
import { TacticalTabs } from './TacticalTabs';

interface MobileBottomSheetProps {
  state: GameState;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onUnlockTech: (nodeId: string) => void;
  onCovertAction: (actionId: string) => void;
  onOpenSaveModal: () => void;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  state,
  activeTab,
  onTabChange,
  onUnlockTech,
  onCovertAction,
  onOpenSaveModal,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const navItems: Array<{
    id: SidebarTab;
    label: string;
    icon: typeof GitBranch;
  }> = [
    { id: 'tech', label: 'Árbol', icon: GitBranch },
    { id: 'parties', label: state.act === 1 ? 'Partidos' : 'Bloques', icon: Users },
    { id: 'covert', label: 'Cloacas', icon: EyeOff },
    { id: 'log', label: 'Registro', icon: ScrollText },
  ];

  const handleNavClick = (tab: SidebarTab) => {
    if (isOpen && activeTab === tab) {
      setIsOpen(false);
      return;
    }
    onTabChange(tab);
    setIsOpen(true);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const delta = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (delta > 35) {
      setIsExpanded(true);
    } else if (delta < -35) {
      if (isExpanded) setIsExpanded(false);
      else setIsOpen(false);
    }
  };

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Operaciones';

  return (
    <div className="lg:hidden">
      {/* Scrim when mobile sheet is open */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-30 bg-[var(--md-scrim)] md-transition"
        />
      )}

      {/* M3 Bottom Sheet Drawer */}
      {isOpen && (
        <section
          aria-label={`Panel ${activeLabel}`}
          className={`fixed bottom-[76px] left-0 right-0 z-40 rounded-t-[28px] bg-[var(--md-surface-container-low)] border-t border-[var(--md-outline-variant)]/70 shadow-2xl flex flex-col md-transition ${
            isExpanded ? 'h-[80dvh]' : 'h-[56dvh]'
          }`}
        >
          {/* Sheet Drag Handle & Header */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="px-4 pt-2.5 pb-2 flex flex-col items-center gap-1.5 border-b border-[var(--md-outline-variant)]/50 shrink-0"
          >
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              aria-label={isExpanded ? 'Reducir altura del panel' : 'Ampliar altura del panel'}
              className="w-10 h-1.5 rounded-full bg-[var(--md-outline-variant)]"
            />
            <div className="w-full flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[var(--md-on-surface)] truncate">
                  {activeLabel} · {state.countryName}
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  aria-label={isExpanded ? 'Reducir panel' : 'Expandir panel'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)]"
                >
                  <ChevronDown
                    className={`w-4 h-4 md-transition ${isExpanded ? '' : 'rotate-180'}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Cerrar panel operativo"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            <TacticalTabs
              state={state}
              activeTab={activeTab}
              onTabChange={onTabChange}
              onUnlockTech={onUnlockTech}
              onCovertAction={onCovertAction}
              onOpenSaveModal={onOpenSaveModal}
              hideTabBar
            />
          </div>

          <div className="px-4 py-2 border-t border-[var(--md-outline-variant)]/50 bg-[var(--md-surface-container)] flex items-center justify-between gap-2 shrink-0">
            <PwaInstallButton compact />
            <div className="ml-auto">
              <KofiFooterButton compact />
            </div>
          </div>
        </section>
      )}

      {/* M3 Bottom Navigation Bar */}
      <nav
        aria-label="Navegación operativa móvil"
        className="fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[var(--md-surface-container-low)] border-t border-[var(--md-outline-variant)]/70"
      >
        <div className="h-[76px] px-2 grid grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id && isOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-expanded={isActive}
                className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
              >
                <span
                  className={`w-16 h-8 rounded-full flex items-center justify-center md-transition ${
                    isActive
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span
                  className={`text-[11px] leading-none ${
                    isActive
                      ? 'text-[var(--md-on-surface)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
