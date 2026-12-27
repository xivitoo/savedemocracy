import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  COUNTRY_QUICK_FOCUSES,
  GeoRegionCollection,
  loadCountryGeo,
  loadWorldBlocsGeo,
  MapQuickFocus,
  OVERSEAS_EXCLUDE_BY_COUNTRY,
} from '../data/geo/geoLoader';
import {
  computeBlocTerritorialView,
  computeConquestGradientVector,
  computeRegionTerritorialView,
} from '../engine/territorialColor';
import { ThemeMode } from '../hooks/useTheme';
import { GameState, MapBubble, Region, WorldBloc } from '../types/game';

interface InteractiveMapProps {
  state: GameState;
  theme: ThemeMode;
  onCollectBubble: (bubbleId: string) => void;
}

interface HoveredInfo {
  title: string;
  subtitle: string;
  playerLabel: string;
  playerShare: number;
  playerColor: string;
  rivalLabel: string;
  rivalShare: number;
  rivalColor: string;
  metrics: string[];
  stateLabel: string;
  x: number;
  y: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function extractPrimaryCityLabel(region: Region): string {
  const parenMatch = region.name.match(/\(([^)]+)\)/);
  if (parenMatch && parenMatch[1]) {
    return parenMatch[1].split('/')[0].trim();
  }
  return region.shortCode || region.name.split(' ')[0];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCartoTileUrl(theme: ThemeMode): string {
  const customUrl = (import.meta.env.VITE_CARTODB_TILE_URL as string | undefined)?.trim();
  const apiKey = (import.meta.env.VITE_CARTODB_API_KEY as string | undefined)?.trim();
  const style = theme === 'dark' ? 'dark_all' : 'light_all';

  let url =
    customUrl && customUrl.length > 0
      ? customUrl.replace('{style}', style)
      : `https://{s}.basemaps.cartocdn.com/rastertiles/${style}/{z}/{x}/{y}{r}.png`;

  if (apiKey && apiKey.length > 0) {
    const encoded = encodeURIComponent(apiKey);
    if (url.includes('{key}') || url.includes('{api_key}')) {
      url = url.replace(/\{key\}|\{api_key\}/g, encoded);
    } else if (!/[?&](key|api_key)=/i.test(url)) {
      const sep = url.includes('?') ? '&' : '?';
      url = `${url}${sep}key=${encoded}`;
    }
  }
  return url;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  state,
  theme,
  onCollectBubble,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const svgRendererRef = useRef<L.SVG | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const haloLayerRef = useRef<L.GeoJSON | null>(null);
  const cityLayerRef = useRef<L.LayerGroup | null>(null);
  const bubbleLayerRef = useRef<L.LayerGroup | null>(null);
  const affinityLayerRef = useRef<L.LayerGroup | null>(null);

  const featureLayerMapRef = useRef<Map<string, L.Path>>(new Map());
  const centersMapRef = useRef<Map<string, [number, number]>>(new Map());

  const [geoData, setGeoData] = useState<GeoRegionCollection | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<HoveredInfo | null>(null);
  const [mapZoom, setMapZoom] = useState<number>(5);
  const [activeFocusId, setActiveFocusId] = useState<string>('main');

  // Keep latest state accessible for Leaflet event listeners without rebuilding layers
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const onCollectBubbleRef = useRef(onCollectBubble);
  onCollectBubbleRef.current = onCollectBubble;

  const playerParty = state.parties.find((p) => p.id === state.playerPartyId);
  const playerColor = playerParty?.color ?? '#2563EB';
  const scenario = useMemo(() => getCountryScenario(state.countryId), [state.countryId]);
  const quickFocuses = state.act === 1 ? COUNTRY_QUICK_FOCUSES[state.countryId] : undefined;

  // Identify initial Ground Zero / origin region center for directional conquest waves
  const originCenter = useMemo<[number, number] | null>(() => {
    if (state.act === 2) {
      const hq = state.worldBlocs.find((b) => b.isHQ);
      return (hq && centersMapRef.current.get(hq.id)) || [40.4, -3.7];
    }
    const topRegion = [...state.regions].sort((a, b) => b.playerSupport - a.playerSupport)[0];
    const originId = topRegion?.id ?? scenario.capitalRegionId;
    return centersMapRef.current.get(originId) ?? centersMapRef.current.get(scenario.capitalRegionId) ?? null;
  }, [state.act, state.regions, state.worldBlocs, scenario.capitalRegionId, geoData]);

  // Helper to compute bounds for current geo collection
  const fitMapToFocus = (
    map: L.Map,
    collection: GeoRegionCollection,
    focus?: MapQuickFocus
  ) => {
    if (latestStateRef.current.act === 2) {
      map.fitBounds(
        [
          [-50, -132],
          [68, 152],
        ],
        { padding: [16, 16], animate: true }
      );
      return;
    }

    const exclude = new Set(
      focus?.excludeIds ?? OVERSEAS_EXCLUDE_BY_COUNTRY[latestStateRef.current.countryId] ?? []
    );
    const only = focus?.onlyIds ? new Set(focus.onlyIds) : null;

    const filtered = collection.features.filter((f) => {
      if (only) return only.has(f.properties.id);
      return !exclude.has(f.properties.id);
    });

    const targetCollection: GeoRegionCollection = {
      type: 'FeatureCollection',
      features: filtered.length > 0 ? filtered : collection.features,
    };
    const temp = L.geoJSON(targetCollection);
    const bounds = temp.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [26, 26], maxZoom: 9, animate: true });
    }
  };

  // 1. Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: 2,
      maxZoom: 12,
      zoomSnap: 0.25,
      worldCopyJump: false,
    });

    const haloPane = map.createPane('countryHaloPane');
    haloPane.style.zIndex = '405';
    haloPane.style.pointerEvents = 'none';

    const regionsPane = map.createPane('regionsPane');
    regionsPane.style.zIndex = '410';

    const affinityPane = map.createPane('affinityPane');
    affinityPane.style.zIndex = '425';
    affinityPane.style.pointerEvents = 'none';

    const citiesPane = map.createPane('citiesPane');
    citiesPane.style.zIndex = '435';
    citiesPane.style.pointerEvents = 'none';

    const bubblesPane = map.createPane('bubblesPane');
    bubblesPane.style.zIndex = '455';

    const renderer = L.svg({ padding: 0.65, pane: 'regionsPane' });
    svgRendererRef.current = renderer;

    const tileLayer = L.tileLayer(buildCartoTileUrl(theme), {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    cityLayerRef.current = L.layerGroup([], { pane: 'citiesPane' }).addTo(map);
    bubbleLayerRef.current = L.layerGroup([], { pane: 'bubblesPane' }).addTo(map);
    affinityLayerRef.current = L.layerGroup([], { pane: 'affinityPane' }).addTo(map);

    map.setView([40.4, -3.7], 5);

    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    map.on('mouseout', () => {
      setHoveredId(null);
      setHoveredInfo(null);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      svgRendererRef.current = null;
      geoLayerRef.current = null;
      haloLayerRef.current = null;
    };
  }, []);

  // 2. Sync CartoDB Basemap Style when theme changes
  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(buildCartoTileUrl(theme));
  }, [theme]);

  // 3. Load real GeoJSON for Act I country or Act II world blocs
  useEffect(() => {
    let cancelled = false;
    setActiveFocusId('main');
    setHoveredId(null);
    setHoveredInfo(null);

    const load = async () => {
      const data =
        state.act === 1
          ? await loadCountryGeo(state.countryId)
          : await loadWorldBlocsGeo();
      if (!cancelled && data) {
        setGeoData(data);
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [state.act, state.countryId]);

  // 4. Mount GeoJSON vector polygons & country outer border halo when geoData loads
  useEffect(() => {
    const map = mapRef.current;
    const renderer = svgRendererRef.current;
    if (!map || !renderer || !geoData) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
      geoLayerRef.current = null;
    }
    if (haloLayerRef.current) {
      haloLayerRef.current.remove();
      haloLayerRef.current = null;
    }
    featureLayerMapRef.current.clear();
    centersMapRef.current.clear();

    for (const f of geoData.features) {
      centersMapRef.current.set(f.properties.id, f.properties.center);
    }

    // Outer country/bloc silhouette halo behind regions so national border pops cleanly
    const haloLayer = L.geoJSON(geoData, {
      pane: 'countryHaloPane',
      interactive: false,
      style: () => ({
        fill: false,
        color: theme === 'dark' ? '#f5f5f5' : '#0a0a0a',
        weight: state.act === 1 ? 4.2 : 2.2,
        opacity: state.act === 1 ? 0.72 : 0.4,
        lineJoin: 'round',
        lineCap: 'round',
      }),
    }).addTo(map);
    haloLayerRef.current = haloLayer;

    const inspectFeature = (id: string, originalEvent: MouseEvent | TouchEvent) => {
      const st = latestStateRef.current;
      const pParty = st.parties.find((p) => p.id === st.playerPartyId);
      const pColor = pParty?.color ?? '#2563EB';
      const rect = wrapperRef.current?.getBoundingClientRect();

      let x = 220;
      let y = 140;
      if ('clientX' in originalEvent) {
        x = originalEvent.clientX - (rect?.left ?? 0);
        y = originalEvent.clientY - (rect?.top ?? 0);
      } else if (originalEvent.touches?.[0]) {
        x = originalEvent.touches[0].clientX - (rect?.left ?? 0);
        y = originalEvent.touches[0].clientY - (rect?.top ?? 0);
      }

      if (st.act === 1) {
        const reg = st.regions.find((r) => r.id === id);
        if (!reg) return;
        const tv = computeRegionTerritorialView(reg, st.parties, st.playerPartyId);
        let stateLabel = 'Normal';
        if ((reg.lawfareUntilDay ?? 0) >= st.day) stateLabel = 'Lawfare activo';
        else if (st.alert >= 25 && reg.isCapital) stateLabel = 'Censura / Shadowban';
        else if ((reg.revoltLevel ?? 0) >= 50) stateLabel = 'Revuelta territorial';
        else if (reg.playerSupport >= 45) stateLabel = 'Conquistado';
        else if (tv.isPlayerLeading) stateLabel = 'Ventaja local';

        setHoveredId(id);
        setHoveredInfo({
          title: reg.name,
          subtitle: `${reg.seats} escaños · ${(reg.population / 1_000_000).toFixed(2)}M hab.`,
          playerLabel: pParty?.shortName ?? 'Partido',
          playerShare: tv.playerShare,
          playerColor: tv.playerColor,
          rivalLabel: tv.rivalShortName,
          rivalShare: tv.rivalShare,
          rivalColor: tv.rivalColor,
          metrics: [
            `Urbanización: ${Math.round(reg.urbanization * 100)}% · Salud econ.: ${reg.economicHealth}%`,
          ],
          stateLabel,
          x,
          y,
        });
      } else {
        const bloc = st.worldBlocs.find((b) => b.id === id);
        if (!bloc) return;
        const bv = computeBlocTerritorialView(bloc, pColor);
        const stateLabel = bloc.isHQ
          ? 'Cuartel General (HQ)'
          : bloc.revoltLevel >= 50
            ? 'Revuelta local'
            : bloc.isControlled
              ? 'Bloque controlado'
              : 'En expansión';

        setHoveredId(id);
        setHoveredInfo({
          title: bloc.name,
          subtitle: `${bloc.regionGroup} · Peso ${bloc.populationWeight}%`,
          playerLabel: st.totalPartyName?.slice(0, 12) || pParty?.shortName || 'Total',
          playerShare: bloc.playerInfluence,
          playerColor: bv.playerColor,
          rivalLabel: bloc.localParties[0] ?? 'Local',
          rivalShare: Math.max(0, 100 - bloc.playerInfluence),
          rivalColor: bv.rivalColor,
          metrics: [
            `Estabilidad dem.: ${bloc.democraticStability}% · ${bloc.localParties.slice(0, 3).join(', ')}`,
          ],
          stateLabel,
          x,
          y,
        });
      }
    };

    const geoLayer = L.geoJSON(geoData, {
      pane: 'regionsPane',
      style: () => ({
        renderer,
        color: theme === 'dark' ? '#dde4e2' : '#161d1c',
        weight: 1.15,
        opacity: 0.78,
        fillColor: '#64748b',
        fillOpacity: 0.65,
      }),
      onEachFeature: (feature, layer) => {
        const id = (feature.properties as { id: string }).id;
        featureLayerMapRef.current.set(id, layer as L.Path);

        layer.on('mouseover', (ev) => {
          inspectFeature(id, ev.originalEvent);
        });
        layer.on('mousemove', (ev) => {
          inspectFeature(id, ev.originalEvent);
        });
        layer.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          inspectFeature(id, ev.originalEvent);
        });
        layer.on('mouseout', () => {
          setHoveredId((prev) => (prev === id ? null : prev));
        });
      },
    }).addTo(map);

    geoLayerRef.current = geoLayer;
    fitMapToFocus(map, geoData);
  }, [geoData]);

  // Update outer border halo contrast when theme switches
  useEffect(() => {
    if (!haloLayerRef.current) return;
    haloLayerRef.current.setStyle({
      color: theme === 'dark' ? '#f5f5f5' : '#0a0a0a',
    });
  }, [theme]);

  // 5. Update SVG territorial conquest gradients, strokes, city hubs & bubbles on every state tick
  useEffect(() => {
    const map = mapRef.current;
    const renderer = svgRendererRef.current as unknown as { _container?: SVGSVGElement } | null;
    if (!map || !geoData) return;

    const svgEl = renderer?._container ?? map.getPanes().regionsPane?.querySelector('svg');
    let defsEl: SVGDefsElement | null = null;

    if (svgEl) {
      defsEl = svgEl.querySelector('#sd-map-defs') as SVGDefsElement | null;
      if (!defsEl) {
        defsEl = document.createElementNS(SVG_NS, 'defs');
        defsEl.setAttribute('id', 'sd-map-defs');
        svgEl.insertBefore(defsEl, svgEl.firstChild);
      }
      // Clear previous gradients cleanly
      while (defsEl.firstChild) {
        defsEl.removeChild(defsEl.firstChild);
      }

      // Lawfare hatched pattern
      const pat = document.createElementNS(SVG_NS, 'pattern');
      pat.setAttribute('id', 'sd-lawfare-pat');
      pat.setAttribute('width', '8');
      pat.setAttribute('height', '8');
      pat.setAttribute('patternTransform', 'rotate(45 0 0)');
      pat.setAttribute('patternUnits', 'userSpaceOnUse');
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '0');
      line.setAttribute('x2', '0');
      line.setAttribute('y2', '8');
      line.setAttribute('stroke', '#ef4444');
      line.setAttribute('stroke-width', '2.5');
      line.setAttribute('stroke-opacity', '0.6');
      pat.appendChild(line);
      defsEl.appendChild(pat);
    }

    const addConquestGradient = (
      id: string,
      pCol: string,
      rCol: string,
      ratio: number,
      targetCenter: [number, number] | null
    ): string => {
      if (!defsEl || ratio <= 0.01) return rCol;
      if (ratio >= 0.99) return pCol;

      const gradId = `sd-grad-${id}`;
      const vec = computeConquestGradientVector(originCenter, targetCenter);
      const grad = document.createElementNS(SVG_NS, 'linearGradient');
      grad.setAttribute('id', gradId);
      grad.setAttribute('x1', vec.x1);
      grad.setAttribute('y1', vec.y1);
      grad.setAttribute('x2', vec.x2);
      grad.setAttribute('y2', vec.y2);

      const pct = Math.round(ratio * 100);
      const edgeStart = Math.max(0, pct - 4);
      const edgeEnd = Math.min(100, pct + 4);

      const stops: Array<[string, string]> = [
        ['0%', pCol],
        [`${edgeStart}%`, pCol],
        [`${edgeEnd}%`, rCol],
        ['100%', rCol],
      ];
      for (const [offset, stopColor] of stops) {
        const stop = document.createElementNS(SVG_NS, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', stopColor);
        grad.appendChild(stop);
      }
      defsEl.appendChild(grad);
      return `url(#${gradId})`;
    };

    const cityGroup = cityLayerRef.current;
    cityGroup?.clearLayers();

    if (state.act === 1) {
      const regById = new Map(state.regions.map((r) => [r.id, r]));
      const denseMode = state.regions.length > 26 && mapZoom < 5.5;

      for (const [id, layer] of featureLayerMapRef.current.entries()) {
        const reg = regById.get(id);
        if (!reg) continue;

        const tv = computeRegionTerritorialView(reg, state.parties, state.playerPartyId);
        const center = centersMapRef.current.get(id) ?? null;
        const fillPaint = addConquestGradient(
          id,
          tv.playerColor,
          tv.rivalColor,
          tv.conquestRatio,
          center
        );

        const isHovered = hoveredId === id;
        const underLawfare = (reg.lawfareUntilDay ?? 0) >= state.day;

        layer.setStyle({
          fillColor: fillPaint,
          fillOpacity: isHovered ? 0.86 : 0.72,
          color: underLawfare
            ? '#dc2626'
            : isHovered
              ? theme === 'dark'
                ? '#ffffff'
                : '#000000'
              : theme === 'dark'
                ? 'rgba(245,245,245,0.65)'
                : 'rgba(15,23,42,0.7)',
          weight: isHovered ? 2.5 : underLawfare ? 2.2 : 1.15,
          dashArray: underLawfare ? '5 3' : undefined,
        });

        // City / Hub Dot + Adaptive Label
        if (center && cityGroup) {
          const cityLabel = denseMode ? reg.shortCode || id.slice(0, 3).toUpperCase() : extractPrimaryCityLabel(reg);
          const hubColor = tv.isPlayerLeading ? tv.playerColor : tv.rivalColor;
          const dotSize = reg.isCapital ? 11 : 7;
          const haloTextShadow =
            theme === 'dark'
              ? '0 1px 3px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)'
              : '0 1px 2px rgba(255,255,255,0.95), 0 0 4px rgba(255,255,255,0.95)';
          const textColor = theme === 'dark' ? '#f5f5f5' : '#0a0a0a';
          const showText = !denseMode || reg.isCapital || reg.seats >= 14 || isHovered;

          const html = `
            <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:none;white-space:nowrap;">
              <span style="width:${dotSize}px;height:${dotSize}px;border-radius:9999px;background:${hubColor};border:${reg.isCapital ? '2.5px' : '1.5px'} solid ${theme === 'dark' ? '#ffffff' : '#0a0a0a'};box-shadow:0 1px 3px rgba(0,0,0,0.45);display:block;"></span>
              ${
                showText
                  ? `<span style="margin-top:2px;font-size:${denseMode ? '9px' : '10px'};line-height:1.05;font-weight:700;color:${textColor};text-shadow:${haloTextShadow};letter-spacing:-0.01em;">
                      ${escapeHtml(cityLabel)}
                    </span>
                    <span style="font-family:var(--font-mono);font-size:9px;line-height:1;font-weight:700;color:${textColor};text-shadow:${haloTextShadow};">
                      ${reg.playerSupport.toFixed(0)}%
                    </span>`
                  : ''
              }
            </div>
          `;
          L.marker(center, {
            pane: 'citiesPane',
            interactive: false,
            icon: L.divIcon({
              className: 'sd-city-marker',
              html,
              iconSize: [0, 0],
            }),
          }).addTo(cityGroup);
        }
      }
    } else {
      // Act II World Blocs
      const blocById = new Map(state.worldBlocs.map((b) => [b.id, b]));
      for (const [id, layer] of featureLayerMapRef.current.entries()) {
        const bloc = blocById.get(id);
        if (!bloc) continue;
        const bv = computeBlocTerritorialView(bloc, playerColor);
        const center = centersMapRef.current.get(id) ?? null;
        const fillPaint = addConquestGradient(
          id,
          bv.playerColor,
          bv.rivalColor,
          bv.conquestRatio,
          center
        );
        const isHovered = hoveredId === id;

        layer.setStyle({
          fillColor: fillPaint,
          fillOpacity: isHovered ? 0.88 : 0.74,
          color: bloc.isHQ
            ? '#f59e0b'
            : isHovered
              ? theme === 'dark'
                ? '#ffffff'
                : '#000000'
              : theme === 'dark'
                ? 'rgba(245,245,245,0.55)'
                : 'rgba(15,23,42,0.65)',
          weight: bloc.isHQ ? 2.6 : isHovered ? 2.4 : 1.1,
        });

        if (center && cityGroup) {
          const haloTextShadow =
            theme === 'dark'
              ? '0 1px 3px rgba(0,0,0,0.95)'
              : '0 1px 2px rgba(255,255,255,0.95)';
          const textColor = theme === 'dark' ? '#f5f5f5' : '#0a0a0a';
          const shortLabel = bloc.isHQ ? `HQ · ${bloc.name.split(' ')[0]}` : bloc.name.split(' ')[0];

          L.marker(center, {
            pane: 'citiesPane',
            interactive: false,
            icon: L.divIcon({
              className: 'sd-city-marker',
              html: `
                <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:none;white-space:nowrap;">
                  <span style="width:${bloc.isHQ ? 11 : 7}px;height:${bloc.isHQ ? 11 : 7}px;border-radius:9999px;background:${bloc.isControlled || bloc.isHQ ? playerColor : bv.rivalColor};border:1.5px solid ${bloc.isHQ ? '#f59e0b' : '#ffffff'};display:block;"></span>
                  <span style="margin-top:2px;font-size:10px;line-height:1.05;font-weight:700;color:${textColor};text-shadow:${haloTextShadow};">${escapeHtml(shortLabel)}</span>
                  <span style="font-family:var(--font-mono);font-size:9px;line-height:1;font-weight:700;color:${textColor};text-shadow:${haloTextShadow};">${bloc.playerInfluence.toFixed(0)}%</span>
                </div>
              `,
              iconSize: [0, 0],
            }),
          }).addTo(cityGroup);
        }
      }
    }

    // Affinity lines in Act II on hover
    const affinityGroup = affinityLayerRef.current;
    affinityGroup?.clearLayers();
    if (state.act === 2 && hoveredId && affinityGroup) {
      const src = state.worldBlocs.find((b) => b.id === hoveredId);
      const srcCenter = centersMapRef.current.get(hoveredId);
      if (src && srcCenter) {
        for (const affId of src.affinities) {
          const dstCenter = centersMapRef.current.get(affId);
          if (!dstCenter) continue;
          L.polyline([srcCenter, dstCenter], {
            pane: 'affinityPane',
            color: playerColor,
            weight: 2,
            dashArray: '5 4',
            opacity: 0.85,
            interactive: false,
          }).addTo(affinityGroup);
        }
      }
    }

    // Interactive Map Bubbles positioned on real [lat, lng] centers
    const bubbleGroup = bubbleLayerRef.current;
    if (bubbleGroup) {
      bubbleGroup.clearLayers();
      for (const b of state.bubbles) {
        const center = centersMapRef.current.get(b.targetId);
        if (!center) continue;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = `${b.label} (+${b.cpReward} CP, +${b.voteReward}% voto)`;
        btn.setAttribute('aria-label', `Recoger oportunidad: ${b.label}`);
        btn.className =
          'w-11 h-11 rounded-full bg-[var(--md-warning-container)] hover:brightness-95 border-2 border-[var(--md-on-warning-container)] shadow-lg flex items-center justify-center animate-sd-bubble cursor-pointer';
        btn.innerHTML = getBubbleSvgMarkup(b);
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          onCollectBubbleRef.current(b.id);
        });

        L.marker(center, {
          pane: 'bubblesPane',
          icon: L.divIcon({
            className: 'sd-city-marker',
            html: btn,
            iconSize: [44, 44],
            iconAnchor: [22, 22],
          }),
        }).addTo(bubbleGroup);
      }
    }
  }, [state, geoData, theme, hoveredId, mapZoom, playerColor, originCenter]);

  const topLegendParties = useMemo(() => {
    const rivals = state.parties
      .filter((p) => !p.isPlayer && !p.isAbstention && !p.isBanned)
      .sort((a, b) => b.voteShare - a.voteShare)
      .slice(0, 4);
    return playerParty ? [playerParty, ...rivals] : rivals;
  }, [state.parties, playerParty]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetView = () => {
    if (!mapRef.current || !geoData) return;
    setActiveFocusId('main');
    fitMapToFocus(mapRef.current, geoData);
  };

  const handleSelectFocus = (focus: MapQuickFocus) => {
    if (!mapRef.current || !geoData) return;
    setActiveFocusId(focus.id);
    fitMapToFocus(mapRef.current, geoData, focus);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative flex-1 w-full h-full overflow-hidden bg-[var(--md-surface-container-low)] select-none isolate"
    >
      {/* Real CartoDB + Leaflet GeoJSON Map */}
      <div
        ref={mapContainerRef}
        className="sd-leaflet-map w-full h-full z-0"
        aria-label={
          state.act === 1
            ? `Mapa cartográfico electoral de ${state.countryName}`
            : 'Mapamundi geopolítico CartoDB de expansión global'
        }
      />

      {/* Top-Left Party Color Conquest Legend & Overseas Quick Focus */}
      <div className="pointer-events-auto absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100%-5.5rem)]">
        <div className="rounded-2xl border border-[var(--md-outline-variant)]/80 md-bar-glass px-3 py-2 shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--md-on-surface-variant)] mb-1">
            {state.act === 1
              ? 'Conquista Territorial por Partido'
              : 'Avance del Partido Total'}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {state.act === 1 ? (
              topLegendParties.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--md-on-surface)]"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-[var(--md-on-surface)]/25"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className={p.isPlayer ? 'font-bold underline decoration-2' : ''}>
                    {p.shortName}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-[var(--md-on-surface-variant)]">
                    {p.voteShare.toFixed(0)}%
                  </span>
                </span>
              ))
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--md-on-surface)]">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: playerColor }}
                  />
                  <span>{state.totalPartyName ?? 'Partido Total'}</span>
                </span>
                <span className="text-[10px] text-[var(--md-on-surface-variant)]">
                  absorbe bloques locales
                </span>
              </>
            )}
          </div>
        </div>

        {quickFocuses && (
          <div className="flex flex-wrap gap-1.5">
            {quickFocuses.map((f) => {
              const isAct = activeFocusId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleSelectFocus(f)}
                  className={`min-h-[36px] px-3 rounded-full border text-[11px] font-semibold shadow-xs md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                    isAct
                      ? 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] border-[var(--md-tertiary)]'
                      : 'md-bar-glass border-[var(--md-outline-variant)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom-Right Zoom Controls */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Acercar mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--md-outline-variant)] md-bar-glass text-[var(--md-on-surface)] shadow-sm hover:bg-[var(--md-surface-container-high)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Alejar mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--md-outline-variant)] md-bar-glass text-[var(--md-on-surface)] shadow-sm hover:bg-[var(--md-surface-container-high)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Restablecer vista del mapa"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--md-outline-variant)] md-bar-glass text-[var(--md-on-surface)] shadow-sm hover:bg-[var(--md-surface-container-high)] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)]"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Hover / Tap Tooltip with Two-Party Territorial Tug-of-War Bar */}
      {hoveredInfo && (
        <div
          style={{
            left: Math.min(
              Math.max(12, hoveredInfo.x + 16),
              Math.max(12, (wrapperRef.current?.clientWidth ?? 640) - 290)
            ),
            top: Math.min(
              Math.max(12, hoveredInfo.y - 20),
              Math.max(12, (wrapperRef.current?.clientHeight ?? 480) - 180)
            ),
          }}
          className="pointer-events-none absolute z-30 w-68 rounded-2xl border border-[var(--md-outline-variant)] md-bar-glass p-3.5 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--md-on-surface)] truncate">
                {hoveredInfo.title}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[var(--md-on-surface-variant)]">
                {hoveredInfo.subtitle}
              </p>
            </div>
            <span className="text-[10px] font-semibold text-[var(--md-on-surface-variant)] inline-flex items-center gap-1 shrink-0">
              {hoveredInfo.stateLabel.includes('Lawfare') && (
                <Gavel className="w-3 h-3 text-[var(--md-error)]" />
              )}
              {hoveredInfo.stateLabel.includes('Censura') && (
                <ShieldAlert className="w-3 h-3 text-[var(--md-warning)]" />
              )}
              {hoveredInfo.stateLabel.includes('HQ') && (
                <Crown className="w-3 h-3 text-[var(--md-warning)]" />
              )}
              {hoveredInfo.stateLabel}
            </span>
          </div>

          {/* Live Color Tug-of-War Bar */}
          <div className="mt-2.5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--md-on-surface)]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: hoveredInfo.playerColor }}
                />
                {hoveredInfo.playerLabel}: {hoveredInfo.playerShare.toFixed(1)}%
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--md-on-surface-variant)]">
                {hoveredInfo.rivalLabel}: {hoveredInfo.rivalShare.toFixed(1)}%
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: hoveredInfo.rivalColor }}
                />
              </span>
            </div>
            <div className="h-2 w-full rounded-full overflow-hidden flex bg-[var(--md-surface-container-highest)]">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.min(
                    100,
                    (hoveredInfo.playerShare /
                      Math.max(1, hoveredInfo.playerShare + hoveredInfo.rivalShare)) *
                      100
                  )}%`,
                  backgroundColor: hoveredInfo.playerColor,
                }}
              />
              <div
                className="h-full flex-1 transition-all duration-200"
                style={{ backgroundColor: hoveredInfo.rivalColor }}
              />
            </div>
          </div>

          <div className="mt-2 space-y-1 border-t border-[var(--md-outline-variant)]/60 pt-1.5 text-[11px] text-[var(--md-on-surface-variant)] font-mono tabular-nums">
            {hoveredInfo.metrics.map((m) => (
              <p key={m}>{m}</p>
            ))}
          </div>
        </div>
      )}

      {/* Hidden icon reference kept to ensure lucide tree-shaking stays happy if needed */}
      <span className="hidden" aria-hidden="true">
        <AlertTriangle />
        <Flame />
        <TrendingUp />
        <Sparkles />
      </span>
    </div>
  );
};

function getBubbleSvgMarkup(b: MapBubble): string {
  if (b.type === 'scandal') {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`;
  }
  if (b.type === 'strike') {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#450a0a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`;
  }
  if (b.type === 'viral') {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#082f49" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`;
  }
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#022c22" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`;
}
