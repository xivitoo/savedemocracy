import { TechBranch, TechNode } from '../../types/game';
import { APPARATUS_TECH_NODES } from './apparatusTech';
import { COVERT_TECH_NODES } from './covertTech';
import { DIGITAL_TECH_NODES } from './digitalTech';
import { DISCOURSE_TECH_NODES } from './discourseTech';
import { GLOBAL_TECH_NODES } from './globalTech';
import { MEDIA_TECH_NODES } from './mediaTech';
import { TERRITORIAL_TECH_NODES } from './territorialTech';

export const ALL_TECH_NODES: TechNode[] = [
  ...MEDIA_TECH_NODES,
  ...DISCOURSE_TECH_NODES,
  ...APPARATUS_TECH_NODES,
  ...TERRITORIAL_TECH_NODES,
  ...DIGITAL_TECH_NODES,
  ...COVERT_TECH_NODES,
  ...GLOBAL_TECH_NODES,
];

export const TECH_BRANCH_META: Record<
  TechBranch,
  { label: string; shortLabel: string; description: string }
> = {
  media: {
    label: 'Medios y Viralidad',
    shortLabel: 'Medios',
    description: 'Velocidad de penetración territorial y defensa contra shadowban.',
  },
  discourse: {
    label: 'Discurso e Ideología',
    shortLabel: 'Discurso',
    description: 'Desplaza tu vector 6D para absorber votantes y romper suelos rivales.',
  },
  apparatus: {
    label: 'Aparato y Financiación',
    shortLabel: 'Aparato',
    description: 'Generación de Capital Político, militancia y escudo jurídico.',
  },
  territorial: {
    label: 'Territorio y Calle',
    shortLabel: 'Territorio',
    description: 'Ateneos vecinales, comarcas agrarias, cinturones industriales y alcaldías.',
  },
  digital: {
    label: 'Digital e IA Política',
    shortLabel: 'Digital',
    description: 'Telemetría en tiempo real, infraestructura soberana y estrategia algorítmica.',
  },
  covert: {
    label: 'Cloacas y Operación Negra',
    shortLabel: 'Cloacas',
    description: 'Atajos de alto impacto que disparan la Sospecha Legal.',
  },
  global: {
    label: 'Hegemonía Global (Acto II)',
    shortLabel: 'Global',
    description: 'Contagio geopolítico, blindaje del HQ y freno a La Cura Democrática.',
  },
};

export function getTechNodeById(id: string): TechNode | undefined {
  return ALL_TECH_NODES.find((node) => node.id === id);
}
