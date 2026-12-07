import React, { useMemo, useState } from 'react';
import {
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
  '#0D9488',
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
    <div className="min-h-dvh flex flex-col bg-neutral-50 dark:bg-[#0f0f0f] text-neutral-950 dark:text-neutral-100">
      {/* Top Bar */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="https://xiviot.com/"
              className="min-h-[44px] px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              <span>← Volver a la Suite</span>
            </a>
            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <img
                src={logoSrc}
                alt="Logotipo Save Democracy by XivIoT"
                className="w-8 h-8 rounded-md object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
              />
              <span className="text-sm font-bold tracking-tight truncate">
                Save Democracy by XivIoT
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PwaInstallButton compact />
            <button
              type="button"
              onClick={onOpenImportModal}
              aria-label="Importar JSON o paquete comunitario"
              className="min-h-[44px] px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
            >
              <FileJson className="w-4 h-4" />
              <span className="hidden sm:inline">Importar JSON</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Cambiar tema claro u oscuro"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Hero, Fiction Notice & Scenario Briefing */}
        <section className="lg:col-span-5 space-y-5">
          {/* Mandatory Fiction & Non-Indoctrination Disclaimer */}
          <div
            role="note"
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 space-y-1.5"
          >
            <p className="text-xs font-bold text-neutral-950 dark:text-neutral-100 inline-flex items-center gap-1.5">
              <Info className="w-4 h-4 shrink-0" />
              <span>Aviso de Ficción y Neutralidad Política</span>
            </p>
            <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              Este es un <strong>juego puramente ficticio y satírico, sin afiliación política ni ideológica ninguna</strong>. No busca adoctrinar ni promover ninguna postura real; todas las siglas y nombres de líderes incluidos por defecto están modificados de forma satírica y sin logotipos. <strong>Disfrutar con responsabilidad.</strong>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <img
              src={logoSrc}
              alt="Emblema Save Democracy by XivIoT"
              className="w-16 h-16 rounded-xl object-cover border border-neutral-200 dark:border-neutral-800 shadow-sm shrink-0"
            />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Save Democracy by XivIoT
              </h1>
              <p className="mt-1 text-xs font-mono text-neutral-600 dark:text-neutral-400">
                24 países completos · Acto I Nacional y Acto II Global
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            Funda una fuerza política desde su Ciudad Cero, desplaza tu vector ideológico para captar escaños y resiste los contraataques de la oposición. Al conquistar el parlamento nacional, refunda el Estado como Partido Total y expande tu bloque por 20 regiones mundiales antes de que La Cura Democrática te detenga.
          </p>

          {savedExists && (
            <div className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Campaña guardada disponible</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Autoguardado local listo para reanudar al instante.
                </p>
              </div>
              <button
                type="button"
                onClick={onResumeSaved}
                className="min-h-[44px] px-4 rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reanudar</span>
              </button>
            </div>
          )}

          {/* Community Pack Status Hint */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                {communityPack
                  ? 'Modo Comunidad activo (nombres reales sin logos)'
                  : 'Modo Satírico Ficticio activo (por defecto)'}
              </p>
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                {communityPack
                  ? communityPack.attribution
                  : 'Puedes activar el paquete de nombres reales de la comunidad en Importar JSON.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="min-h-[44px] px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 whitespace-nowrap"
            >
              Configurar
            </button>
          </div>

          {/* Meta & Achievements */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                Historial de Campañas
              </span>
              <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {meta.gamesPlayed} jugadas · {meta.act1Wins} Acto I · {meta.act2Wins} Acto II
              </span>
            </div>
            {meta.achievements.length > 0 ? (
              <div className="space-y-1.5 text-xs">
                {meta.achievements.map((a) => (
                  <p key={a.id} className="text-neutral-700 dark:text-neutral-300">
                    <span className="font-semibold">{a.title}</span> — {a.description}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Aún no hay hitos desbloqueados. Gana el Acto I o completa la hegemonía global para registrar logros locales.
              </p>
            )}
          </div>
        </section>

        {/* Right Column: Campaign Setup Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-5"
        >
          {/* Country Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                1. Escenario Nacional (Acto I · 24 países)
              </p>
            </div>

            {/* Region Group Switcher */}
            <div className="grid grid-cols-3 gap-1.5">
              {GROUP_LABELS.map((g) => {
                const isGroupActive = selectedGroup === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGroupSwitch(g.id)}
                    className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold border transition-colors ${
                      isGroupActive
                        ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100'
                        : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            {/* Country Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto tactical-scroll pr-1">
              {groupCountries.map((c) => {
                const active = countryId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCountry(c.id)}
                    className={`min-h-[48px] text-left rounded-lg border p-2.5 transition-colors ${
                      active
                        ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                        : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <p className="text-xs font-bold truncate">{c.name}</p>
                    <p className="mt-0.5 text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                      {c.regions.length} distritos · {c.totalSeats} esc.
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Country Details + Rival Parties Preview (Text only, NO logos) */}
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3 space-y-2">
              <p className="text-xs text-neutral-700 dark:text-neutral-300">
                {selectedCountry.description}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                {selectedCountry.parties
                  .filter((p) => !p.isAbstention)
                  .slice(0, 5)
                  .map((p) => (
                    <span key={p.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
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
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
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
                className="w-full min-h-[44px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="party-short"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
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
                className="w-full min-h-[44px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 font-mono text-sm uppercase"
              />
            </div>
          </div>

          {/* Tactical Color */}
          <div>
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              Color Táctico (Mapa y Hemiciclo)
            </p>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Seleccionar color ${hex}`}
                  className={`w-11 h-11 rounded-lg border-2 transition-transform ${
                    color === hex
                      ? 'border-neutral-950 dark:border-white scale-105'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Starting Ideology Axis (6D) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                3. Ejes Ideológicos de Partida (6 ejes)
              </p>
              <button
                type="button"
                onClick={() => setUseCustomAxes((v) => !v)}
                className="min-h-[36px] px-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-[11px] font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {useCustomAxes
                  ? 'Usar selector rápido (1 eje)'
                  : 'Combinar 6 ejes libremente'}
              </button>
            </div>

            {!useCustomAxes ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {IDEOLOGY_AXES_META.map((ax) => (
                    <button
                      key={ax.id}
                      type="button"
                      onClick={() => handleAxisQuickPick(ax.id, startingOrientation)}
                      className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        startingAxis === ax.id
                          ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                          : 'border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      {ax.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAxisQuickPick(startingAxis, -1)}
                    className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium ${
                      startingOrientation === -1
                        ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800 font-semibold'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {selectedAxisMeta.negLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAxisQuickPick(startingAxis, 1)}
                    className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium ${
                      startingOrientation === 1
                        ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800 font-semibold'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    {selectedAxisMeta.posLabel}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3 space-y-2.5">
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  Combina libremente los 6 ejes (-80 a +80) para perfilar tu posición inicial exacta frente a los rivales.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {IDEOLOGY_AXES_META.map((ax) => {
                    const val = customIdeology[ax.id];
                    return (
                      <div key={ax.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                            {ax.label}
                          </span>
                          <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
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
                          className="w-full accent-neutral-900 dark:accent-neutral-100"
                        />
                        <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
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
            <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              4. Ciudad / Región Cero (6 despliegues tácticos)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GROUND_ZERO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGroundZeroType(opt.id)}
                  className={`min-h-[48px] text-left rounded-lg border p-2.5 transition-colors ${
                    groundZeroType === opt.id
                      ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.title}</p>
                  <p className="mt-0.5 text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>

            {groundZeroType === 'custom' && (
              <div>
                <label
                  htmlFor="custom-ground-zero"
                  className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Selecciona distrito / estado / ciudad de inicio en {selectedCountry.name}
                </label>
                <select
                  id="custom-ground-zero"
                  value={effectiveCustomRegionId}
                  onChange={(e) => setCustomRegionId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-3 text-xs font-medium"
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
            className="w-full min-h-[48px] rounded-lg bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950 text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Play className="w-4 h-4" />
            <span>Comenzar Campaña en {selectedCountry.name}</span>
          </button>
        </form>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-600 dark:text-neutral-400">
          <p>
            Save Democracy by XivIoT · Obra ficticia sin afiliación política · Offline-first
          </p>
          <KofiFooterButton compact />
        </div>
      </footer>
    </div>
  );
};
