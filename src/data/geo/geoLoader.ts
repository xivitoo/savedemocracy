import type { GeoJsonObject, Geometry } from 'geojson';

export interface GeoRegionFeature {
  type: 'Feature';
  properties: {
    id: string;
    center: [number, number]; // [lat, lng]
  };
  geometry: Geometry;
}

export interface GeoRegionCollection extends GeoJsonObject {
  type: 'FeatureCollection';
  features: GeoRegionFeature[];
}

const countryGeoModules = import.meta.glob<{ default: GeoRegionCollection }>(
  './countries/*.json'
);

const worldGeoLoader = () =>
  import('./worldBlocsGeo.json') as unknown as Promise<{
    default: GeoRegionCollection;
  }>;

const geoCache = new Map<string, GeoRegionCollection>();

export async function loadCountryGeo(
  countryId: string
): Promise<GeoRegionCollection | null> {
  const key = `country_${countryId}`;
  const cached = geoCache.get(key);
  if (cached) return cached;

  const path = `./countries/${countryId}.json`;
  const loader = countryGeoModules[path];
  if (!loader) return null;

  const mod = await loader();
  geoCache.set(key, mod.default);
  return mod.default;
}

export async function loadWorldBlocsGeo(): Promise<GeoRegionCollection> {
  const cached = geoCache.get('world_blocs');
  if (cached) return cached;

  const mod = await worldGeoLoader();
  geoCache.set('world_blocs', mod.default);
  return mod.default;
}

export interface MapQuickFocus {
  id: string;
  label: string;
  excludeIds?: string[];
  onlyIds?: string[];
}

export const OVERSEAS_EXCLUDE_BY_COUNTRY: Record<string, string[]> = {
  es: ['canarias'],
  pt: ['acores', 'madeira'],
  fr: ['guadeloupe', 'martinique', 'guyane', 'reunion', 'mayotte'],
  us: ['alaska', 'hawaii'],
  co: ['san_andres'],
  fi: ['aland'],
};

export const COUNTRY_QUICK_FOCUSES: Record<string, MapQuickFocus[]> = {
  es: [
    { id: 'main', label: 'Península', excludeIds: ['canarias'] },
    { id: 'canarias', label: 'Canarias', onlyIds: ['canarias'] },
  ],
  pt: [
    { id: 'main', label: 'Continental', excludeIds: ['acores', 'madeira'] },
    { id: 'islands', label: 'Açores / Madeira', onlyIds: ['acores', 'madeira'] },
  ],
  fr: [
    {
      id: 'main',
      label: 'Métropole',
      excludeIds: ['guadeloupe', 'martinique', 'guyane', 'reunion', 'mayotte'],
    },
    { id: 'guyane', label: 'Guyane', onlyIds: ['guyane'] },
    { id: 'carib', label: 'Antillas', onlyIds: ['guadeloupe', 'martinique'] },
    { id: 'indian', label: 'Océano Índico', onlyIds: ['reunion', 'mayotte'] },
  ],
  us: [
    { id: 'main', label: 'Continental (48)', excludeIds: ['alaska', 'hawaii'] },
    { id: 'alaska', label: 'Alaska', onlyIds: ['alaska'] },
    { id: 'hawaii', label: 'Hawaii', onlyIds: ['hawaii'] },
  ],
};
