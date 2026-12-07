import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { GameState, SidebarTab } from '../types/game';
import { KofiFooterButton } from './KofiSupport';
import { PwaInstallButton } from './PwaControls';
import { TacticalTabs } from './TacticalTabs';

type SheetSnap = 'peek' | 'half' | 'full';

interface MobileBottomSheetProps {
  state: GameState;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onUnlockTech: (nodeId: string) => void;
  onCovertAction: (actionId: string) => void;
  onOpenSaveModal: () => void;
}

const SNAP_HEIGHTS: Record<SheetSnap, string> = {
  peek: 'h-[64px]',
  half: 'h-[52dvh]',
  full: 'h-[86dvh]',
};

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  state,
  activeTab,
  onTabChange,
  onUnlockTech,
  onCovertAction,
  onOpenSaveModal,
}) => {
  const [snap, setSnap] = useState<SheetSnap>('peek');
  const touchStartYRef = useRef<number | null>(null);

  const cycleSnap = () => {
    setSnap((prev) =>
      prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'peek'
    );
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
      setSnap((prev) => (prev === 'peek' ? 'half' : 'full'));
    } else if (delta < -35) {
      setSnap((prev) => (prev === 'full' ? 'half' : 'peek'));
    }
  };

  return (
    <section
      aria-label="Panel operativo móvil"
      className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 rounded-t-2xl border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md shadow-2xl transition-all duration-200 flex flex-col pb-safe ${SNAP_HEIGHTS[snap]}`}
    >
      {/* Drag / Tap Header */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="px-4 py-2 flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 shrink-0"
      >
        <button
          type="button"
          onClick={cycleSnap}
          className="min-h-[44px] flex-1 flex items-center gap-3 text-left"
          aria-label="Desplegar o contraer panel operativo"
        >
          <span className="w-8 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700 shrink-0" />
          <span className="text-xs font-semibold text-neutral-950 dark:text-neutral-100 truncate">
            {snap === 'peek'
              ? 'Operaciones · Toca para abrir panel'
              : `Panel Operativo · ${state.countryName}`}
          </span>
        </button>

        <button
          type="button"
          onClick={cycleSnap}
          aria-label={snap === 'full' ? 'Contraer panel' : 'Expandir panel'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-neutral-700 dark:text-neutral-300"
        >
          {snap === 'full' ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>

      {snap !== 'peek' && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 flex flex-col">
            <TacticalTabs
              state={state}
              activeTab={activeTab}
              onTabChange={(t) => {
                onTabChange(t);
              }}
              onUnlockTech={onUnlockTech}
              onCovertAction={onCovertAction}
              onOpenSaveModal={onOpenSaveModal}
            />
          </div>
          <div className="px-4 py-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
            <PwaInstallButton compact />
            <div className="ml-auto">
              <KofiFooterButton compact />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
