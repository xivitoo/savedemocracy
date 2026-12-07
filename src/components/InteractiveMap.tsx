import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Flame,
  Gavel,
  Maximize2,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getCountryScenario } from '../data/countries';
import { GameState, MapBubble, Region, WorldBloc } from '../types/game';

interface InteractiveMapProps {
  state: GameState;
  onCollectBubble: (bubbleId: string) => void;
}

interface HoveredInfo {
  title: string;
  subtitle: string;
  metrics: string[];
  stateLabel: string;
  x: number;
  y: number;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  state,
  onCollectBubble,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<HoveredInfo | null>(null);

  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
  const playerColor = playerParty?.color ?? '#171717';
  const scenario = useMemo(() => getCountryScenario(state.countryId), [state.countryId]);
  const viewBox = state.act === 1 ? scenario.mapViewBox : '0 0 1000 520';

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((z) => Math.max(0.8, Math.min(3.2, Number((z * factor).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const getRegionStateInfo = (r: Region): { label: string; badge: 'lawfare' | 'censored' | 'revolt' | 'controlled' | 'normal' } => {
    if ((r.lawfareUntilDay ?? 0) >= state.day) {
      return { label: 'Lawfare activo', badge: 'lawfare' };
    }
    if (state.alert >= 25 && r.isCapital) {
      return { label: 'Censura / Shadowban', badge: 'censored' };
    }
    if ((r.revoltLevel ?? 0) >= 50) {
      return { label: 'Revuelta territorial', badge: 'revolt' };
    }
    if (r.playerSupport >= 45) {
      return { label: 'Conquistado', badge: 'controlled' };
    }
    return { label: 'Normal', badge: 'normal' };
  };

  const getBlocStateInfo = (b: WorldBloc): { label: string; badge: 'hq' | 'controlled' | 'revolt' | 'normal' } => {
    if (b.isHQ) return { label: 'Cuartel General (HQ)', badge: 'hq' };
    if (b.revoltLevel >= 50) return { label: 'Revuelta local', badge: 'revolt' };
    if (b.isControlled) return { label: 'Bloque controlado', badge: 'controlled' };
    return { label: 'En expansión', badge: 'normal' };
  };

  const handleRegionInspect = (r: Region, e: React.MouseEvent | React.TouchEvent) => {
    setHoveredId(r.id);
    const rect = containerRef.current?.getBoundingClientRect();
    let clientX = 200;
    let clientY = 140;
    if ('clientX' in e) {
      clientX = e.clientX - (rect?.left ?? 0);
      clientY = e.clientY - (rect?.top ?? 0);
    }
    const status = getRegionStateInfo(r);
    setHoveredInfo({
      title: r.name,
      subtitle: `${r.seats} escaños · ${(r.population / 1_000_000).toFixed(2)}M hab.`,
      metrics: [
        `Apoyo ${playerParty?.shortName ?? 'Partido'}: ${r.playerSupport.toFixed(1)}%`,
        `Urbanización: ${Math.round(r.urbanization * 100)}% · Salud econ.: ${r.economicHealth}%`,
      ],
      stateLabel: status.label,
      x: clientX,
      y: clientY,
    });
  };

  const handleBlocInspect = (b: WorldBloc, e: React.MouseEvent | React.TouchEvent) => {
    setHoveredId(b.id);
    const rect = containerRef.current?.getBoundingClientRect();
    let clientX = 200;
    let clientY = 140;
    if ('clientX' in e) {
      clientX = e.clientX - (rect?.left ?? 0);
      clientY = e.clientY - (rect?.top ?? 0);
    }
    const status = getBlocStateInfo(b);
    setHoveredInfo({
      title: b.name,
      subtitle: `${b.regionGroup} · Peso ${b.populationWeight}%`,
      metrics: [
        `Influencia: ${b.playerInfluence.toFixed(1)}% · Estabilidad dem.: ${b.democraticStability}%`,
        `Fuerzas locales: ${b.localParties.slice(0, 3).join(', ')}`,
      ],
      stateLabel: status.label,
      x: clientX,
      y: clientY,
    });
  };

  const renderBubbleIcon = (b: MapBubble) => {
    switch (b.type) {
      case 'scandal':
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-950" />;
      case 'strike':
        return <Flame className="w-3.5 h-3.5 text-red-950" />;
      case 'viral':
        return <TrendingUp className="w-3.5 h-3.5 text-sky-950" />;
      case 'funding':
        return <Sparkles className="w-3.5 h-3.5 text-emerald-950" />;
    }
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        handlePointerUp();
        setHoveredInfo(null);
        setHoveredId(null);
      }}
      className="relative flex-1 w-full h-full overflow-hidden bg-neutral-100 dark:bg-[#141414] select-none cursor-grab active:cursor-grabbing"
    >
      {/* Subtle tactical grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-15"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(115,115,115,0.35) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Zoom Controls */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3.2, Number((z + 0.25).toFixed(2))))}
          aria-label="Acercar mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 text-neutral-800 dark:text-neutral-200 shadow-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
          aria-label="Alejar mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 text-neutral-800 dark:text-neutral-200 shadow-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Restablecer vista del mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 text-neutral-800 dark:text-neutral-200 shadow-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* SVG Map Canvas */}
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-75 ease-out"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        <svg
          viewBox={viewBox}
          className="w-full h-full max-w-[1100px] max-h-[82vh] p-4 sm:p-8"
          role="img"
          aria-label={
            state.act === 1
              ? `Mapa electoral interactivo de ${state.countryName}`
              : 'Mapamundi geopolítico de expansión global'
          }
        >
          <defs>
            <pattern
              id="lawfare-hatch"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="#ef4444"
                strokeWidth="2"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>

          {state.act === 1 ? (
            <g>
              {state.regions.map((r) => {
                const status = getRegionStateInfo(r);
                const isHovered = hoveredId === r.id;
                const fillOpacity = Math.min(0.88, 0.12 + (r.playerSupport / 100) * 0.85);
                return (
                  <g
                    key={r.id}
                    onMouseEnter={(e) => handleRegionInspect(r, e)}
                    onClick={(e) => handleRegionInspect(r, e)}
                    className="cursor-pointer transition-opacity"
                  >
                    <path
                      d={r.svgPath}
                      fill={playerColor}
                      fillOpacity={fillOpacity}
                      stroke={isHovered ? '#0a0a0a' : 'currentColor'}
                      strokeWidth={isHovered ? 2.4 : 1.1}
                      className="text-neutral-400 dark:text-neutral-600 transition-colors"
                    />
                    {status.badge === 'lawfare' && (
                      <path
                        d={r.svgPath}
                        fill="url(#lawfare-hatch)"
                        pointerEvents="none"
                      />
                    )}
                    <text
                      x={r.labelX}
                      y={r.labelY - 3}
                      textAnchor="middle"
                      className={`fill-neutral-900 dark:fill-neutral-100 font-semibold pointer-events-none ${
                        state.regions.length > 24 ? 'text-[8px]' : 'text-[9px]'
                      }`}
                    >
                      {state.regions.length > 20 && zoom < 1.45 && r.shortCode
                        ? r.shortCode
                        : r.name.split(' ')[0]}
                    </text>
                    <text
                      x={r.labelX}
                      y={r.labelY + 8}
                      textAnchor="middle"
                      className="fill-neutral-700 dark:fill-neutral-300 font-mono text-[8px] font-medium pointer-events-none"
                    >
                      {r.playerSupport.toFixed(0)}%
                    </text>
                  </g>
                );
              })}
            </g>
          ) : (
            <g>
              {/* Affinity connection lines on hovered bloc */}
              {hoveredId &&
                (() => {
                  const source = state.worldBlocs.find((b) => b.id === hoveredId);
                  if (!source) return null;
                  return source.affinities.map((affId) => {
                    const target = state.worldBlocs.find((b) => b.id === affId);
                    if (!target) return null;
                    return (
                      <line
                        key={`${source.id}-${target.id}`}
                        x1={source.labelX}
                        y1={source.labelY}
                        x2={target.labelX}
                        y2={target.labelY}
                        stroke={playerColor}
                        strokeWidth={1.6}
                        strokeDasharray="4 3"
                        strokeOpacity={0.75}
                        pointerEvents="none"
                      />
                    );
                  });
                })()}

              {state.worldBlocs.map((b) => {
                const isHovered = hoveredId === b.id;
                const fillOpacity = b.isHQ
                  ? 0.9
                  : Math.min(0.86, 0.1 + (b.playerInfluence / 100) * 0.85);
                return (
                  <g
                    key={b.id}
                    onMouseEnter={(e) => handleBlocInspect(b, e)}
                    onClick={(e) => handleBlocInspect(b, e)}
                    className="cursor-pointer"
                  >
                    <path
                      d={b.svgPath}
                      fill={b.isControlled || b.isHQ ? playerColor : playerColor}
                      fillOpacity={fillOpacity}
                      stroke={b.isHQ ? '#f59e0b' : isHovered ? '#171717' : 'currentColor'}
                      strokeWidth={b.isHQ ? 2.5 : isHovered ? 2.2 : 1.1}
                      className="text-neutral-400 dark:text-neutral-700"
                    />
                    <text
                      x={b.labelX}
                      y={b.labelY - 3}
                      textAnchor="middle"
                      className="fill-neutral-900 dark:fill-neutral-100 text-[9.5px] font-semibold pointer-events-none"
                    >
                      {b.isHQ ? `HQ · ${b.name.split(' ')[0]}` : b.name.split(' ')[0]}
                    </text>
                    <text
                      x={b.labelX}
                      y={b.labelY + 9}
                      textAnchor="middle"
                      className="fill-neutral-700 dark:fill-neutral-300 font-mono text-[9px] pointer-events-none"
                    >
                      {b.playerInfluence.toFixed(0)}%
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Interactive Map Bubbles inside SVG coordinate space via foreignObject */}
          {state.bubbles.map((bubble) => (
            <foreignObject
              key={bubble.id}
              x={bubble.x - 22}
              y={bubble.y - 22}
              width={44}
              height={44}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCollectBubble(bubble.id);
                }}
                title={`${bubble.label} (+${bubble.cpReward} CP, +${bubble.voteReward}% voto)`}
                aria-label={`Recoger oportunidad: ${bubble.label}`}
                className="w-11 h-11 rounded-full bg-amber-400 hover:bg-amber-300 border-2 border-neutral-950 shadow-md flex items-center justify-center animate-sd-bubble cursor-pointer"
              >
                {renderBubbleIcon(bubble)}
              </button>
            </foreignObject>
          ))}
        </svg>
      </div>

      {/* Hover / Tap Tooltip */}
      {hoveredInfo && (
        <div
          style={{
            left: Math.min(Math.max(12, hoveredInfo.x + 14), 480),
            top: Math.min(Math.max(12, hoveredInfo.y - 20), 340),
          }}
          className="pointer-events-none absolute z-30 w-64 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm p-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-neutral-950 dark:text-neutral-100">
                {hoveredInfo.title}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {hoveredInfo.subtitle}
              </p>
            </div>
            <span className="text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1 shrink-0">
              {hoveredInfo.stateLabel.includes('Lawfare') && <Gavel className="w-3 h-3 text-red-500" />}
              {hoveredInfo.stateLabel.includes('Censura') && <ShieldAlert className="w-3 h-3 text-amber-500" />}
              {hoveredInfo.stateLabel.includes('HQ') && <Crown className="w-3 h-3 text-amber-500" />}
              {hoveredInfo.stateLabel}
            </span>
          </div>
          <div className="mt-2 space-y-1 border-t border-neutral-200 dark:border-neutral-800 pt-2 text-[11px] text-neutral-700 dark:text-neutral-300 font-mono tabular-nums">
            {hoveredInfo.metrics.map((m) => (
              <p key={m}>{m}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
