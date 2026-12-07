import { Region } from '../../types/game';

export interface BoxRegionSpec {
  id: string;
  name: string;
  shortCode: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pop: number; // en miles
  seats: number;
  urb: number;
  econ: number;
  isCapital?: boolean;
  isPeripheralBonus?: boolean;
}

/**
 * Convierte bloques geográficos posicionados en un lienzo 800x620 a polígonos SVG ligeramente achaflanados
 * y calcula automáticamente vecinos adyacentes para la difusión territorial.
 */
export function buildRegionsFromSpecs(specs: BoxRegionSpec[]): Region[] {
  const regions: Region[] = specs.map((s) => {
    const c = Math.min(4, Math.floor(Math.min(s.w, s.h) * 0.12));
    const x1 = s.x + 1;
    const y1 = s.y + 1;
    const x2 = s.x + s.w - 1;
    const y2 = s.y + s.h - 1;

    const svgPath =
      c > 0
        ? `M ${x1 + c} ${y1} L ${x2 - c} ${y1} L ${x2} ${y1 + c} L ${x2} ${y2 - c} L ${x2 - c} ${y2} L ${x1 + c} ${y2} L ${x1} ${y2 - c} L ${x1} ${y1 + c} Z`
        : `M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2} L ${x1} ${y2} Z`;

    return {
      id: s.id,
      name: s.name,
      shortCode: s.shortCode,
      population: Math.round(s.pop * 1000),
      seats: s.seats,
      urbanization: s.urb,
      economicHealth: s.econ,
      playerSupport: 0,
      alertLevel: 0,
      isCapital: s.isCapital,
      isPeripheralBonus: s.isPeripheralBonus,
      svgPath,
      labelX: Math.round(s.x + s.w / 2),
      labelY: Math.round(s.y + s.h / 2),
      neighbors: [],
    };
  });

  // Compute adjacency between regions whose bounding boxes touch or sit within 14px
  for (let i = 0; i < specs.length; i++) {
    const a = specs[i];
    const adj: string[] = [];
    for (let j = 0; j < specs.length; j++) {
      if (i === j) continue;
      const b = specs[j];
      const horizOverlap =
        Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > -14;
      const vertOverlap =
        Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > -14;
      if (horizOverlap && vertOverlap) {
        adj.push(b.id);
      }
    }
    regions[i].neighbors = adj;
  }

  return regions;
}
