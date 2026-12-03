// src/hex.ts

export type Axial = { q: number; r: number };

export const key = (h: Axial): string => `${h.q},${h.r}`;

export const parseKey = (k: string): Axial => {
  const [q, r] = k.split(',').map(Number);
  return { q, r };
};

/** 6 направлений соседей в axial-координатах */
export const DIRECTIONS: readonly Axial[] = [
  { q: +1, r: 0 },
  { q: +1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: +1 },
  { q: 0, r: +1 },
];

export function neighbors(h: Axial): Axial[] {
  return DIRECTIONS.map((d) => ({ q: h.q + d.q, r: h.r + d.r }));
}

/** Расстояние в гекс-сетке (axial → cube) */
export function distance(a: Axial, b: Axial): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
}

/** Генерация гексагонального поля заданного радиуса (ромб/круг — берём круг) */
export function generateHexMap(radius: number): Axial[] {
  const result: Axial[] = [];
  for (let q = -radius; q <= radius; q++) {
    const rMin = Math.max(-radius, -q - radius);
    const rMax = Math.min(radius, -q + radius);
    for (let r = rMin; r <= rMax; r++) {
      result.push({ q, r });
    }
  }
  return result;
}