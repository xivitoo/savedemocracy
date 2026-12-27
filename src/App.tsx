import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  EyeOff,
  FastForward,
  FileJson,
  GitBranch,
  Home,
  Moon,
  Pause,
  Play,
  ScrollText,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EndScreenModal } from './components/EndScreenModal';
import { EventModal } from './components/EventModal';
import { HemicycleBar } from './components/HemicycleBar';
import { InteractiveMap } from './components/InteractiveMap';
import { KOFI_URL, KofiCupIcon, KofiFloatingToast, KofiFooterButton } from './components/KofiSupport';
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

  const navItems: Array<{
    id: SidebarTab;
    label: string;
    keyHint: string;
    icon: typeof GitBranch;
  }> = [
    { id: 'tech', label: 'Árbol', keyHint: '1', icon: GitBranch },
    {
      id: 'parties',
      label: gameState.act === 1 ? 'Partidos' : 'Bloques',
      keyHint: '2',
      icon: Users,
    },
    { id: 'covert', label: 'Cloacas', keyHint: '3', icon: EyeOff },
    { id: 'log', label: 'Registro', keyHint: '4', icon: ScrollText },
  ];

  return (
    <div className="h-dvh w-screen overflow-hidden flex bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      {/* Desktop M3 Navigation Rail (88px) */}
      <nav
        aria-label="Navegación principal"
        className="hidden lg:flex w-[88px] shrink-0 h-dvh sticky top-0 flex-col items-center justify-between py-3 px-1.5 bg-[var(--md-surface-container-low)] border-r border-[var(--md-outline-variant)]/70"
      >
        <div className="flex flex-col items-center gap-2.5 w-full">
          <a
            href="https://xiviot.com/"
            title="Volver a la Suite XivIoT"
            aria-label="Volver a la Suite XivIoT"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            <ArrowLeft className="w-5 h-5" />
          </a>

          <img
            src={logoSrc}
            width={40}
            height={40}
            alt="Save Democracy by XivIoT"
            className="w-10 h-10 rounded-xl object-cover border border-[var(--md-outline-variant)]"
          />

          <div className="w-full h-px bg-[var(--md-outline-variant)]/60 my-1" />

          {/* Primary Game Destinations */}
          <div className="flex flex-col items-center gap-1.5 w-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={`${item.label} [${item.keyHint}]`}
                  className="group w-full flex flex-col items-center gap-1 py-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
                >
                  <span
                    className={`w-14 h-8 rounded-full flex items-center justify-center md-transition ${
                      isActive
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                        : 'text-[var(--md-on-surface-variant)] group-hover:bg-[var(--md-surface-container-high)] group-hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span
                    className={`text-[11px] leading-none font-medium ${
                      isActive
                        ? 'text-[var(--md-on-surface)] font-semibold'
                        : 'text-[var(--md-on-surface-variant)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Utility Actions */}
        <div className="flex flex-col items-center gap-1 w-full">
          <button
            type="button"
            onClick={exitToMenu}
            title="Menú principal"
            aria-label="Volver al menú principal"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            <Home className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsSaveModalOpen(true)}
            title="Guardar o importar JSON"
            aria-label="Guardar o cargar JSON"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            <FileJson className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleMute}
            title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title="Cambiar tema"
            aria-label="Cambiar tema"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Apoyar en Ko-fi"
            aria-label="Apoyar el proyecto con una Donación en Ko-fi"
            className="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] hover:opacity-90 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            <KofiCupIcon className="w-4 h-4" />
          </a>
        </div>
      </nav>

      {/* Desktop Operational Drawer Panel */}
      <aside className="hidden lg:flex lg:w-[344px] xl:w-[376px] shrink-0 flex-col bg-[var(--md-surface-container-lowest)] border-r border-[var(--md-outline-variant)]/70">
        <div className="px-4 py-3 border-b border-[var(--md-outline-variant)]/60 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--md-on-surface)] truncate">
              Save Democracy
            </p>
            <p className="text-xs text-[var(--md-on-surface-variant)] truncate">
              {gameState.act === 1
                ? `Acto I · ${gameState.countryName} · ${playerParty?.shortName ?? ''}`
                : `Acto II · ${gameState.totalPartyName ?? 'Partido Total'}`}
            </p>
          </div>
          <PwaInstallButton compact />
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <TacticalTabs
            state={gameState}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onUnlockTech={handleUnlockTech}
            onCovertAction={handleCovertAction}
            onOpenSaveModal={() => setIsSaveModalOpen(true)}
            hideTabBar
            useThinScrollbar
          />
        </div>

        <footer className="px-4 py-2.5 border-t border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-container-low)] flex items-center justify-between gap-2 shrink-0">
          <a
            href="https://xiviot.com/"
            className="text-xs font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] md-transition whitespace-nowrap"
          >
            ← Suite XivIoT
          </a>
          <KofiFooterButton compact />
        </footer>
      </aside>

      {/* Main Viewport Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Compact Sticky Top App Bar */}
        <header className="pt-safe md-bar-glass border-b border-[var(--md-outline-variant)]/70 px-3 sm:px-5 shrink-0 z-20">
          <div className="min-h-14 py-1.5 flex flex-wrap items-center justify-between gap-2">
            {/* Mobile Compact Brand & Actions */}
            <div className="flex lg:hidden items-center gap-1.5 min-w-0">
              <a
                href="https://xiviot.com/"
                aria-label="Volver a la Suite XivIoT"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </a>
              <button
                type="button"
                onClick={exitToMenu}
                aria-label="Menú principal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Core Tactical Metrics */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[var(--md-on-surface)]">
              <span className="inline-flex items-baseline gap-1">
                <strong className="text-[var(--md-tertiary)] font-bold">
                  {Math.floor(gameState.politicalCapital)}
                </strong>
                <span className="text-[var(--md-on-surface-variant)]">CP</span>
              </span>
              <span aria-hidden="true" className="text-[var(--md-outline)]">·</span>
              <span className="font-semibold">{voteOrGlobal}</span>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--md-outline)]">·</span>
              <span
                className={
                  gameState.cohesion < 30
                    ? 'text-[var(--md-error)] font-semibold'
                    : 'text-[var(--md-on-surface-variant)]'
                }
              >
                Cohesión {Math.round(gameState.cohesion)}%
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--md-outline)]">·</span>
              <span
                className={
                  gameState.alert >= 75
                    ? 'text-[var(--md-error)] font-semibold'
                    : gameState.alert >= 50
                      ? 'text-[var(--md-warning)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)]'
                }
              >
                Alerta {Math.round(gameState.alert)}% ({alertStatusText})
              </span>
            </div>

            {/* Simulation Speed & Mobile Theme Toggle */}
            <div className="flex items-center gap-1 ml-auto">
              <span className="font-mono tabular-nums text-xs font-semibold text-[var(--md-on-surface-variant)] mr-1.5">
                Día {gameState.day}
              </span>
              <div
                className="inline-flex items-center rounded-full bg-[var(--md-surface-container)] p-0.5 border border-[var(--md-outline-variant)]/60"
                role="group"
                aria-label="Velocidad de simulación"
              >
                {([0, 1, 2, 3] as GameSpeed[]).map((spd) => {
                  const active = gameState.speed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSpeed(spd)}
                      aria-pressed={active}
                      aria-label={spd === 0 ? 'Pausar simulación' : `Velocidad ${spd}x`}
                      className={`min-h-[40px] min-w-[40px] lg:min-h-[34px] lg:min-w-[36px] rounded-full text-xs font-mono font-semibold flex items-center justify-center md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                        active
                          ? 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)]'
                          : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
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
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Cambiar tema"
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live News Ticker */}
          <div className="overflow-hidden border-t border-[var(--md-outline-variant)]/40 py-1 text-[11px] text-[var(--md-on-surface-variant)]">
            <div className="animate-sd-ticker gap-8">
              {[...gameState.newsTicker, ...gameState.newsTicker].map((item, idx) => (
                <span key={`${item.id}_${idx}`} className="inline-flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[var(--md-outline)]">D{item.day}</span>
                  <span
                    className={
                      item.severity === 'critical'
                        ? 'font-semibold text-[var(--md-error)]'
                        : item.severity === 'warning'
                          ? 'font-medium text-[var(--md-warning)]'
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

        {/* Bottom Hemicycle / Global Cure Strip (clearance for mobile Bottom Nav Bar) */}
        <div className="pb-[76px] lg:pb-0 shrink-0">
          <HemicycleBar state={gameState} />
        </div>
      </div>

      {/* Mobile M3 Bottom Navigation Bar + Bottom Sheet */}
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
