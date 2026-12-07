import { CommunityNamePack, CountryScenario } from '../../types/game';
import { ARGENTINA_SCENARIO } from './argentina';
import {
  AUSTRIA_SCENARIO,
  DENMARK_SCENARIO,
  FINLAND_SCENARIO,
  GERMANY_SCENARIO,
  ITALY_SCENARIO,
  SWEDEN_SCENARIO,
} from './euCentral';
import {
  CZECHIA_SCENARIO,
  GREECE_SCENARIO,
  HUNGARY_SCENARIO,
  POLAND_SCENARIO,
  ROMANIA_SCENARIO,
} from './euEast';
import {
  BELGIUM_SCENARIO,
  FRANCE_SCENARIO,
  IRELAND_SCENARIO,
  NETHERLANDS_SCENARIO,
  PORTUGAL_SCENARIO,
} from './euWest';
import {
  BRAZIL_SCENARIO,
  CHILE_SCENARIO,
  COLOMBIA_SCENARIO,
  PERU_SCENARIO,
} from './latamSouth';
import { MEXICO_SCENARIO } from './mexico';
import { SPAIN_SCENARIO } from './spain';
import { USA_SCENARIO } from './usa';

export const COUNTRY_SCENARIOS: CountryScenario[] = [
  // 17 países de la Unión Europea
  SPAIN_SCENARIO,
  FRANCE_SCENARIO,
  GERMANY_SCENARIO,
  ITALY_SCENARIO,
  PORTUGAL_SCENARIO,
  NETHERLANDS_SCENARIO,
  BELGIUM_SCENARIO,
  IRELAND_SCENARIO,
  AUSTRIA_SCENARIO,
  DENMARK_SCENARIO,
  SWEDEN_SCENARIO,
  FINLAND_SCENARIO,
  POLAND_SCENARIO,
  CZECHIA_SCENARIO,
  HUNGARY_SCENARIO,
  GREECE_SCENARIO,
  ROMANIA_SCENARIO,
  // Estados Unidos
  USA_SCENARIO,
  // 6 países de Latinoamérica
  ARGENTINA_SCENARIO,
  MEXICO_SCENARIO,
  BRAZIL_SCENARIO,
  COLOMBIA_SCENARIO,
  CHILE_SCENARIO,
  PERU_SCENARIO,
];

export function getCountryScenario(id: string): CountryScenario {
  return COUNTRY_SCENARIOS.find((c) => c.id === id) ?? SPAIN_SCENARIO;
}

export function applyCommunityOverridesToScenario(
  scenario: CountryScenario,
  pack: CommunityNamePack | null
): CountryScenario {
  if (!pack) return scenario;
  const countryOverrides = pack.countries[scenario.id];
  if (!countryOverrides) return scenario;

  return {
    ...scenario,
    parties: scenario.parties.map((p) => {
      const ov = countryOverrides[p.id];
      if (!ov || p.isPlayer || p.isAbstention) return p;
      return {
        ...p,
        name: ov.name || p.name,
        shortName: ov.shortName || p.shortName,
        leaderName: ov.leaderName || p.leaderName,
      };
    }),
  };
}
