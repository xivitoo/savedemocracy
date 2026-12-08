import { useEffect, useState } from 'react';
import {
  FastForward,
  FileJson,
  Home,
  Moon,
  Pause,
  Play,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EndScreenModal } from './components/EndScreenModal';
import { EventModal } from './components/EventModal';
import { HemicycleBar } from './components/HemicycleBar';
import { InteractiveMap } from './components/InteractiveMap';
import { KofiFloatingToast, KofiFooterButton } from './components/KofiSupport';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { OfflineIndicator, PwaInstallButton } from './components/PwaControls';
import { SaveLoadModal } from './components/SaveLoadModal';
import { StartScreen } from './components/StartScreen';
import { TacticalTabs } from './components/TacticalTabs';
import { TransitionAct2Modal } from './components/TransitionAct2Modal';
import { calculateGlobalInfluence } from './engine/eventEngine';
import { useGameEngine } from './hooks/useGameEngine';
import { useKofiPrompt } from './hooks/useKofiPrompt';
import { useTheme } from './hooks/useTheme';
import { GameSpeed, SidebarTab } from './types/game';

function getAlertStateLabel(alert: number): string {
  if (alert >= 95) return 'Excepción';
  if (alert >= 75) return 'Lawfare';
  if (alert >= 50) return 'Asfixia Fin.';
  if (alert >= 25) return 'Shadowban';
  return 'Normal';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const kofiPrompt = useKofiPrompt();
  const {
    gameState,
    communityPack,
    savedExists,
    meta,
    isMuted,
    startNewCampaign,
    resumeSavedCampaign,
    exitToMenu,
    resetCampaign,
    setSpeed,
    togglePause,
    handleUnlockTech,
    handleCovertAction,
    handleCollectBubble,
    handleResolveEvent,
    handleTransitionAct2,
    importJsonState,
    activateOfficialCommunityPack,
    disableCommunityPack,
    toggleMute,
  } = useGameEngine();

  const [activeTab, setActiveTab] = useState<SidebarTab>('tech');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);

  const logoSrc = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_vig8csvig8csvig8_c2c54de0.jpg`;

  // Keyboard shortcuts on desktop: Space pause, 1-4 tabs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!gameState) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
      } else if (e.key === '1') {
        setActiveTab('tech');
      } else if (e.key === '2') {
        setActiveTab('parties');
      } else if (e.key === '3') {
        setActiveTab('covert');
      } else if (e.key === '4') {
        setActiveTab('log');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, togglePause]);

  if (!gameState) {
    return (
      <>
        <StartScreen
          savedExists={savedExists}
          meta={meta}
          communityPack={communityPack}
          theme={theme}
          isMuted={isMuted}
          onToggleTheme={toggleTheme}
          onToggleMute={toggleMute}
          onStartNew={startNewCampaign}
          onResumeSaved={resumeSavedCampaign}
          onOpenImportModal={() => setIsSaveModalOpen(true)}
        />
        <SaveLoadModal
          isOpen={isSaveModalOpen}
          gameState={null}
          communityPack={communityPack}
          onClose={() => setIsSaveModalOpen(false)}
          onImport={importJsonState}
          onActivateCommunityPack={activateOfficialCommunityPack}
          onDisableCommunityPack={disableCommunityPack}
        />
        <KofiFloatingToast
          visible={kofiPrompt.isVisible}
          onDismiss={kofiPrompt.dismissPrompt}
        />
        <OfflineIndicator />
      </>
    );
  }

  const playerParty = gameState.parties.find(
    (p) => p.id === gameState.playerPartyId
  );
  const voteOrGlobal =
    gameState.act === 1
      ? `${(playerParty?.voteShare ?? 0).toFixed(1)}% voto`
      : `${calculateGlobalInfluence(gameState).toFixed(1)}% global`;
  const alertStatusText = getAlertStateLabel(gameState.alert);

  return (
    <div className="h-dvh w-screen overflow-hidden flex bg-neutral-50 dark:bg-[#0f0f0f] text-neutral-950 dark:text-neutral-100">
      {/* Desktop Left Tactical Sidebar */}
      <aside className="hidden lg:flex lg:w-[395px] xl:w-[420px] shrink-0 flex-col border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        {/* Sidebar Header */}
        <div className="p-3.5 border-b border-neutral-200 dark:border-neutral-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <a
              href="https://xiviot.com/"
              className="min-h-[44px] px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              <span>← Volver a la Suite</span>
            </a>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={exitToMenu}
                title="Volver al menú principal"
                aria-label="Volver al menú principal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleMuteButton(toggleMute)}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Cambiar tema"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt="Save Democracy by XivIoT"
              className="w-10 h-10 rounded-lg object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">
                Save Democracy by XivIoT
              </p>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                {gameState.act === 1
                  ? `Acto I · ${gameState.countryName} (${playerParty?.shortName ?? ''})`
                  : `Acto II · ${gameState.totalPartyName ?? 'Partido Total'}`}
              </p>
            </div>
          </div>
        </div>

        {/* Operational Tabs */}
        <div className="flex-1 min-h-0 flex flex-col">
          <TacticalTabs
            state={gameState}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onUnlockTech={handleUnlockTech}
            onCovertAction={handleCovertAction}
            onOpenSaveModal={() => setIsSaveModalOpen(true)}
          />
        </div>

        {/* Sidebar Footer */}
        <footer className="p-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
          <PwaInstallButton compact />
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setIsSaveModalOpen(true)}
              aria-label="Guardar o cargar JSON"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <FileJson className="w-4 h-4" />
            </button>
            <KofiFooterButton compact />
          </div>
        </footer>
      </aside>

      {/* Main Viewport Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Top Tactical HUD */}
        <header className="pt-safe border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md px-3 sm:px-4 py-2 shrink-0 z-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Compact Suite Link + Brand */}
            <div className="flex lg:hidden items-center gap-2 min-w-0">
              <a
                href="https://xiviot.com/"
                className="min-h-[44px] px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>← Volver a la Suite</span>
              </a>
              <button
                type="button"
                onClick={exitToMenu}
                aria-label="Menú principal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>

            {/* 5 Core Metrics */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums">
              <span>
                <strong className="text-neutral-950 dark:text-neutral-100">
                  {Math.floor(gameState.politicalCapital)}
                </strong>{' '}
                <span className="text-neutral-500 dark:text-neutral-400">CP</span>
              </span>
              <span>
                <strong className="text-neutral-950 dark:text-neutral-100">
                  {voteOrGlobal}
                </strong>
              </span>
              <span
                className={
                  gameState.cohesion < 30
                    ? 'text-red-600 dark:text-red-400 font-semibold'
                    : ''
                }
              >
                Cohesión {Math.round(gameState.cohesion)}%
              </span>
              <span
                className={
                  gameState.alert >= 50
                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                    : ''
                }
              >
                Alerta {Math.round(gameState.alert)}% ({alertStatusText})
              </span>
            </div>

            {/* Simulation Speed & Mobile Quick Toggles */}
            <div className="flex items-center gap-1.5 ml-auto">
              <span className="font-mono tabular-nums text-xs font-semibold text-neutral-700 dark:text-neutral-300 mr-1">
                Día {gameState.day}
              </span>
              {([0, 1, 2, 3] as GameSpeed[]).map((spd) => {
                const active = gameState.speed === spd;
                return (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeed(spd)}
                    aria-label={spd === 0 ? 'Pausar simulación' : `Velocidad ${spd}x`}
                    className={`min-h-[44px] min-w-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg border text-xs font-mono font-semibold flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {spd === 0 ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : spd === 1 ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : spd === 2 ? (
                      '2×'
                    ) : (
                      <FastForward className="w-3.5 h-3.5" />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Cambiar tema"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live News Ticker */}
          <div className="mt-1.5 overflow-hidden border-t border-neutral-100 dark:border-neutral-800 pt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
            <div className="animate-sd-ticker gap-8">
              {[...gameState.newsTicker, ...gameState.newsTicker].map((item, idx) => (
                <span key={`${item.id}_${idx}`} className="inline-flex items-center gap-2 shrink-0">
                  <span className="font-mono text-neutral-400">D{item.day}</span>
                  <span
                    className={
                      item.severity === 'critical'
                        ? 'font-semibold text-red-600 dark:text-red-400'
                        : item.severity === 'warning'
                          ? 'font-medium text-amber-700 dark:text-amber-400'
                          : ''
                    }
                  >
                    {item.text}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* Interactive CartoDB + GeoJSON Map */}
        <main className="relative flex-1 min-h-0 flex flex-col">
          <InteractiveMap
            state={gameState}
            theme={theme}
            onCollectBubble={handleCollectBubble}
          />
        </main>

        {/* Bottom Hemicycle / Global Cure Strip */}
        <div className="pb-[64px] lg:pb-0 shrink-0">
          <HemicycleBar state={gameState} />
        </div>
      </div>

      {/* Mobile Touch Bottom Sheet */}
      <MobileBottomSheet
        state={gameState}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onUnlockTech={handleUnlockTech}
        onCovertAction={handleCovertAction}
        onOpenSaveModal={() => setIsSaveModalOpen(true)}
      />

      {/* Modals & Prompts */}
      <EventModal
        activeEvent={gameState.activeEvent}
        politicalCapital={gameState.politicalCapital}
        playerIdeology={playerParty?.ideology}
        onSelectOption={handleResolveEvent}
      />

      <TransitionAct2Modal
        state={gameState}
        onConfirm={handleTransitionAct2}
      />

      <EndScreenModal
        state={gameState}
        meta={meta}
        onRestart={resetCampaign}
        onExportJson={() => setIsSaveModalOpen(true)}
      />

      <SaveLoadModal
        isOpen={isSaveModalOpen}
        gameState={gameState}
        communityPack={communityPack}
        onClose={() => setIsSaveModalOpen(false)}
        onImport={importJsonState}
        onActivateCommunityPack={activateOfficialCommunityPack}
        onDisableCommunityPack={disableCommunityPack}
      />

      <KofiFloatingToast
        visible={kofiPrompt.isVisible}
        onDismiss={kofiPrompt.dismissPrompt}
      />

      <OfflineIndicator />
    </div>
  );
}

function onToggleMuteButton(fn: () => void) {
  return () => fn();
}
