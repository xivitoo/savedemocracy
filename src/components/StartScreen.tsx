import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  FileJson,
  Info,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyCommunityOverridesToScenario,
  COUNTRY_SCENARIOS,
} from '../data/countries';
import { ThemeMode } from '../hooks/useTheme';
import {
  CommunityNamePack,
  CountryGroup,
  GroundZeroType,
  IdeologyVector,
  PersistentMeta,
  PlayerSetupConfig,
  StartingAxis,
} from '../types/game';
import { KofiFooterButton } from './KofiSupport';
import { PwaInstallButton } from './PwaControls';

interface StartScreenProps {
  savedExists: boolean;
  meta: PersistentMeta;
  communityPack: CommunityNamePack | null;
  theme: ThemeMode;
  isMuted: boolean;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onStartNew: (config: PlayerSetupConfig) => void;
  onResumeSaved: () => void;
  onOpenImportModal: () => void;
}

const COLOR_PRESETS = [
  '#111827',
  '#DC2626',
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#006a6a',
];

const GROUP_LABELS: Array<{ id: CountryGroup; label: string }> = [
  { id: 'UE', label: 'Unión Europea (17)' },
  { id: 'EEUU', label: 'Estados Unidos (1)' },
  { id: 'LATAM', label: 'Latinoamérica (6)' },
];

const IDEOLOGY_AXES_META: Array<{
  id: StartingAxis;
  label: string;
  negLabel: string;
  posLabel: string;
}> = [
  {
    id: 'economic',
    label: 'Económico',
    negLabel: 'Estatal / Redistribución (-52)',
    posLabel: 'Libre Mercado (+52)',
  },
  {
    id: 'social',
    label: 'Social',
    negLabel: 'Progresista (-52)',
    posLabel: 'Conservador (+52)',
  },
  {
    id: 'sovereignty',
    label: 'Soberanía',
    negLabel: 'Federal / Global (-52)',
    posLabel: 'Soberanista / Central (+52)',
  },
  {
    id: 'ecology',
    label: 'Ecología',
    negLabel: 'Productivista (-52)',
    posLabel: 'Transición Verde (+52)',
  },
  {
    id: 'institutional',
    label: 'Institucional',
    negLabel: 'Asambleario / Directo (-52)',
    posLabel: 'Tecnocracia (+52)',
  },
  {
    id: 'technology',
    label: 'Tecnología',
    negLabel: 'Humanismo Analógico (-52)',
    posLabel: 'Aceleracionismo IA (+52)',
  },
];

const GROUND_ZERO_OPTIONS: Array<{
  id: GroundZeroType;
  title: string;
  desc: string;
}> = [
  {
    id: 'capital',
    title: 'Gran Urbe / Capital',
    desc: '+50% velocidad mediática · Alerta inicial alta (24%)',
  },
  {
    id: 'peripheral',
    title: 'Industrial / Periférica',
    desc: '+40% Cohesión (94%) · Baja vigilancia inicial (7%)',
  },
  {
    id: 'university',
    title: 'Distrito Universitario',
    desc: '+14 CP extra de arranque (42 CP) · Cantera urbana',
  },
  {
    id: 'rural',
    title: 'Comarca Agraria / Rural',
    desc: 'Alerta mínima (2%) · Cohesión máxima de base (96%)',
  },
  {
    id: 'border',
    title: 'Corredor Fronterizo',
    desc: '17% local + 8% contagio inmediato a regiones vecinas',
  },
  {
    id: 'custom',
    title: 'Elegir Ciudad / Región Exacta',
    desc: 'Despliegue libre en cualquier distrito o estado del país',
  },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  savedExists,
  meta,
  communityPack,
  theme,
  isMuted,
  onToggleTheme,
  onToggleMute,
  onStartNew,
  onResumeSaved,
  onOpenImportModal,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<CountryGroup>('UE');
  const [countryId, setCountryId] = useState('es');
  const [partyName, setPartyName] = useState('Alianza Cívica');
  const [shortName, setShortName] = useState('ACV');
  const [color, setColor] = useState('#2563EB');
  const [startingAxis, setStartingAxis] = useState<StartingAxis>('economic');
  const [startingOrientation, setStartingOrientation] = useState<-1 | 1>(-1);
  const [useCustomAxes, setUseCustomAxes] = useState(false);
  const [customIdeology, setCustomIdeology] = useState<Required<IdeologyVector>>({
    economic: -52,
    social: 0,
    sovereignty: 0,
    ecology: 0,
    institutional: 0,
    technology: 0,
  });
  const [groundZeroType, setGroundZeroType] = useState<GroundZeroType>('capital');
  const [customRegionId, setCustomRegionId] = useState<string>('es_mad');

  const groupCountries = useMemo(
    () => COUNTRY_SCENARIOS.filter((c) => c.group === selectedGroup),
    [selectedGroup]
  );

  const selectedCountry = useMemo(() => {
    const raw =
      COUNTRY_SCENARIOS.find((c) => c.id === countryId) ?? COUNTRY_SCENARIOS[0];
    return applyCommunityOverridesToScenario(raw, communityPack);
  }, [countryId, communityPack]);

  const effectiveCustomRegionId = useMemo(() => {
    if (selectedCountry.regions.some((r) => r.id === customRegionId)) {
      return customRegionId;
    }
    return selectedCountry.capitalRegionId;
  }, [selectedCountry, customRegionId]);

  const selectedAxisMeta =
    IDEOLOGY_AXES_META.find((a) => a.id === startingAxis) ?? IDEOLOGY_AXES_META[0];

  const logoSrc = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_vig8csvig8csvig8_c2c54de0.jpg`;

  const handleSelectCountry = (id: string) => {
    setCountryId(id);
    const nextScenario = COUNTRY_SCENARIOS.find((c) => c.id === id);
    if (nextScenario) {
      setCustomRegionId(nextScenario.capitalRegionId);
    }
  };

  const handleGroupSwitch = (grp: CountryGroup) => {
    setSelectedGroup(grp);
    const first = COUNTRY_SCENARIOS.find((c) => c.group === grp);
    if (first) {
      handleSelectCountry(first.id);
    }
  };

  const handleAxisQuickPick = (ax: StartingAxis, orient: -1 | 1) => {
    setStartingAxis(ax);
    setStartingOrientation(orient);
    setCustomIdeology({
      economic: ax === 'economic' ? orient * 52 : 0,
      social: ax === 'social' ? orient * 52 : 0,
      sovereignty: ax === 'sovereignty' ? orient * 52 : 0,
      ecology: ax === 'ecology' ? orient * 52 : 0,
      institutional: ax === 'institutional' ? orient * 52 : 0,
      technology: ax === 'technology' ? orient * 52 : 0,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew({
      countryId,
      partyName,
      shortName,
      color,
      startingAxis,
      startingOrientation,
      customIdeology: useCustomAxes ? customIdeology : undefined,
      groundZeroType,
      customGroundZeroRegionId:
        groundZeroType === 'custom' ? effectiveCustomRegionId : undefined,
    });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      {/* Compact Sticky Glass Top App Bar */}
      <header className="sticky top-0 z-30 pt-safe md-bar-glass border-b border-[var(--md-outline-variant)]/70 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <a
              href="https://xiviot.com/"
              className="min-h-[44px] px-3 rounded-full border border-[var(--md-outline-variant)] text-xs font-semibold text-[var(--md-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--md-surface-container-high)] md-transition whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Suite XivIoT</span>
              <span className="sm:hidden">Suite</span>
            </a>
            <div className="hidden md:flex items-center gap-2.5 min-w-0">
              <img
                src={logoSrc}
                width={32}
                height={32}
                alt="Logotipo Save Democracy by XivIoT"
                className="w-8 h-8 rounded-lg object-cover border border-[var(--md-outline-variant)] shrink-0"
              />
              <span className="text-sm font-bold tracking-tight truncate">
                Save Democracy by XivIoT
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <PwaInstallButton compact />
            <button
              type="button"
              onClick={onOpenImportModal}
              aria-label="Importar JSON o paquete comunitario"
              className="min-h-[44px] px-3.5 rounded-full border border-[var(--md-outline-variant)] text-xs font-medium text-[var(--md-on-surface)] inline-flex items-center gap-1.5 hover:bg-[var(--md-surface-container-high)] md-transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
            >
              <FileJson className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Importar JSON</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Cambiar tema claro u oscuro"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Hero, Fiction Notice & Scenario Briefing */}
        <section className="lg:col-span-5 space-y-5">
          {/* M3 Hero Surface */}
          <div className="rounded-[28px] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] p-6 space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={logoSrc}
                width={64}
                height={64}
                alt="Emblema Save Democracy by XivIoT"
                className="w-16 h-16 rounded-2xl object-cover border border-[var(--md-on-tertiary-container)]/15 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance leading-tight">
                  Save Democracy
                </h1>
                <p className="mt-1 text-xs font-mono opacity-85">
                  24 países · Acto I Nacional · Acto II Global
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed opacity-90">
              Funda tu fuerza desde la Ciudad Cero, desplaza tu vector ideológico 6D y resiste los contraataques rivales. Conquista el parlamento nacional y lidera la expansión por 20 bloques mundiales antes de que La Cura Democrática te detenga.
            </p>

            {savedExists && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onResumeSaved}
                  className="w-full min-h-[48px] px-5 rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reanudar Campaña Guardada</span>
                </button>
              </div>
            )}
          </div>

          {/* Mandatory Fiction & Non-Indoctrination Disclaimer */}
          <div
            role="note"
            className="rounded-[24px] bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)]/70 p-4 space-y-1.5"
          >
            <p className="text-xs font-bold text-[var(--md-on-surface)] inline-flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[var(--md-primary)] shrink-0" />
              <span>Aviso de Ficción y Neutralidad Política</span>
            </p>
            <p className="text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
              Este es un <strong>juego puramente ficticio y satírico, sin afiliación política ni ideológica ninguna</strong>. No busca adoctrinar ni promover ninguna postura real; todas las siglas y nombres de líderes incluidos por defecto están modificados de forma satírica y sin logotipos. <strong>Disfrutar con responsabilidad.</strong>
            </p>
          </div>

          {/* Community Pack Status Hint */}
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)]/70 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--md-on-surface)]">
                {communityPack
                  ? 'Modo Comunidad activo (nombres reales sin logos)'
                  : 'Modo Satírico Ficticio activo'}
              </p>
              <p className="text-[11px] text-[var(--md-on-surface-variant)] mt-0.5 leading-relaxed">
                {communityPack
                  ? communityPack.attribution
                  : 'Puedes activar el paquete de nombres reales de la comunidad en Importar JSON.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="min-h-[44px] px-4 rounded-full border border-[var(--md-outline)] text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] md-transition shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
            >
              Configurar
            </button>
          </div>

          {/* Meta & Achievements */}
          <div className="rounded-[24px] bg-[var(--md-surface-container-low)] border border-[var(--md-outline-variant)]/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[var(--md-on-surface)]">
                <Award className="w-4 h-4 text-[var(--md-tertiary)]" />
                Historial de Campañas
              </span>
              <span className="font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                {meta.gamesPlayed} jug. · {meta.act1Wins} Acto I · {meta.act2Wins} Acto II
              </span>
            </div>
            {meta.achievements.length > 0 ? (
              <div className="space-y-1.5 text-xs">
                {meta.achievements.map((a) => (
                  <p key={a.id} className="text-[var(--md-on-surface-variant)]">
                    <span className="font-semibold text-[var(--md-on-surface)]">{a.title}</span> — {a.description}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Aún no hay hitos desbloqueados. Gana el Acto I o completa la hegemonía global para registrar logros locales.
              </p>
            )}
          </div>
        </section>

        {/* Right Column: Campaign Setup Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-[28px] bg-[var(--md-surface-container-lowest)] border border-[var(--md-outline-variant)]/70 p-5 sm:p-6 space-y-6"
        >
          {/* Country Selection */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-[var(--md-on-surface)]">
              1. Escenario Nacional (Acto I · 24 países)
            </p>

            {/* Region Group Segmented Control */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--md-surface-container)]">
              {GROUP_LABELS.map((g) => {
                const isGroupActive = selectedGroup === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGroupSwitch(g.id)}
                    className={`min-h-[44px] px-2 rounded-full text-xs font-semibold md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      isGroupActive
                        ? 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)]'
                        : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            {/* Country Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto md-scrollbar pr-1">
              {groupCountries.map((c) => {
                const active = countryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCountry(c.id)}
                    className={`min-h-[52px] text-left rounded-2xl border p-3 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      active
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                        : 'border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{c.name}</p>
                    <p className="mt-0.5 text-[11px] font-mono tabular-nums opacity-75">
                      {c.regions.length} distr. · {c.totalSeats} esc.
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Country Details + Rival Parties Preview (Text only, NO logos) */}
            <div className="rounded-2xl bg-[var(--md-surface-container-low)] p-3.5 space-y-2">
              <p className="text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
                {selectedCountry.description}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--md-on-surface-variant)]">
                {selectedCountry.parties
                  .filter((p) => !p.isAbstention)
                  .slice(0, 5)
                  .map((p) => (
                    <span key={p.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-semibold text-[var(--md-on-surface)]">
                        {p.shortName}
                      </span>
                      {p.leaderName && <span>({p.leaderName})</span>}
                    </span>
                  ))}
              </div>
            </div>
          </div>

          {/* Party Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label
                htmlFor="party-name"
                className="block text-xs font-bold text-[var(--md-on-surface)] mb-1.5"
              >
                2. Nombre de tu Partido
              </label>
              <input
                id="party-name"
                type="text"
                maxLength={34}
                required
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                className="w-full min-h-[48px] rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 text-sm text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="party-short"
                className="block text-xs font-bold text-[var(--md-on-surface)] mb-1.5"
              >
                Siglas
              </label>
              <input
                id="party-short"
                type="text"
                maxLength={7}
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value.toUpperCase())}
                className="w-full min-h-[48px] rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 font-mono text-sm uppercase text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
              />
            </div>
          </div>

          {/* Tactical Color */}
          <div>
            <p className="text-xs font-bold text-[var(--md-on-surface)] mb-2">
              Color Táctico (Mapa y Hemiciclo)
            </p>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Seleccionar color ${hex}`}
                  className={`w-11 h-11 rounded-full border-2 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                    color === hex
                      ? 'border-[var(--md-on-surface)] scale-110 ring-2 ring-[var(--md-surface)] ring-inset'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Starting Ideology Axis (6D) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[var(--md-on-surface)]">
                3. Ejes Ideológicos de Partida (6 ejes)
              </p>
              <button
                type="button"
                onClick={() => setUseCustomAxes((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-full border border-[var(--md-outline)] text-[11px] font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] md-transition"
              >
                {useCustomAxes
                  ? 'Usar selector rápido (1 eje)'
                  : 'Combinar 6 ejes libremente'}
              </button>
            </div>

            {!useCustomAxes ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {IDEOLOGY_AXES_META.map((ax) => {
                    const active = startingAxis === ax.id;
                    return (
                      <button
                        key={ax.id}
                        type="button"
                        onClick={() => handleAxisQuickPick(ax.id, startingOrientation)}
                        className={`min-h-[44px] rounded-full border px-3 py-2 text-xs font-semibold md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                          active
                            ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                            : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]'
                        }`}
                      >
                        {ax.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAxisQuickPick(startingAxis, -1)}
                    className={`min-h-[44px] rounded-2xl border px-3 py-2 text-xs font-medium md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      startingOrientation === -1
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] font-semibold'
                        : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)]'
                    }`}
                  >
                    {selectedAxisMeta.negLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAxisQuickPick(startingAxis, 1)}
                    className={`min-h-[44px] rounded-2xl border px-3 py-2 text-xs font-medium md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      startingOrientation === 1
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] font-semibold'
                        : 'border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)]'
                    }`}
                  >
                    {selectedAxisMeta.posLabel}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl bg-[var(--md-surface-container-low)] p-4 space-y-3">
                <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                  Combina libremente los 6 ejes (-80 a +80) para perfilar tu posición inicial exacta frente a los rivales.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {IDEOLOGY_AXES_META.map((ax) => {
                    const val = customIdeology[ax.id];
                    return (
                      <div key={ax.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[var(--md-on-surface)]">
                            {ax.label}
                          </span>
                          <span className="font-mono tabular-nums text-[var(--md-tertiary)] font-semibold">
                            {val > 0 ? `+${val}` : val}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-80}
                          max={80}
                          step={4}
                          value={val}
                          aria-label={`Eje ${ax.label}`}
                          onChange={(e) =>
                            setCustomIdeology((prev) => ({
                              ...prev,
                              [ax.id]: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[var(--md-tertiary)]"
                        />
                        <div className="flex justify-between text-[10px] text-[var(--md-on-surface-variant)]">
                          <span>{ax.negLabel.replace(' (-52)', '')}</span>
                          <span>{ax.posLabel.replace(' (+52)', '')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Ground Zero (6 tactical options + custom region selector) */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[var(--md-on-surface)]">
              4. Ciudad / Región Cero (6 despliegues tácticos)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GROUND_ZERO_OPTIONS.map((opt) => {
                const active = groundZeroType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGroundZeroType(opt.id)}
                    className={`min-h-[52px] text-left rounded-2xl border p-3 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                      active
                        ? 'border-[var(--md-tertiary)] bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)]'
                        : 'border-[var(--md-outline-variant)]/70 bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)]'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.title}</p>
                    <p className="mt-0.5 text-[11px] font-mono opacity-80">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {groundZeroType === 'custom' && (
              <div>
                <label
                  htmlFor="custom-ground-zero"
                  className="block text-[11px] font-semibold text-[var(--md-on-surface-variant)] mb-1.5"
                >
                  Selecciona distrito / estado / ciudad de inicio en {selectedCountry.name}
                </label>
                <select
                  id="custom-ground-zero"
                  value={effectiveCustomRegionId}
                  onChange={(e) => setCustomRegionId(e.target.value)}
                  className="w-full min-h-[48px] rounded-2xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-4 text-xs font-medium text-[var(--md-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)]"
                >
                  {selectedCountry.regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} · {r.seats} escaños · Urb. {Math.round(r.urbanization * 100)}%
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-full bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
          >
            <Play className="w-4 h-4" />
            <span>Comenzar Campaña en {selectedCountry.name}</span>
          </button>
        </form>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-container-low)] px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--md-on-surface-variant)]">
          <p>
            Save Democracy by XivIoT · Obra ficticia sin afiliación política · Offline-first
          </p>
          <KofiFooterButton compact />
        </div>
      </footer>
    </div>
  );
};
