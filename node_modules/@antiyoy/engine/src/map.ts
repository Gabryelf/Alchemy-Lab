// src/map.ts
import type { Hex } from './types.js';
import { generateHexMap, key } from './hex.js';

export interface MapSpec {
  radius: number;
  playersCount: number;
  /** Сколько стартовых клеток у игрока */
  startCells: number;
}

export function createMap(spec: MapSpec, playerIds: string[]): Record<string, Hex> {
  const coords = generateHexMap(spec.radius);
  const hexes: Record<string, Hex> = {};

  for (const c of coords) {
    hexes[key(c)] = {
      q: c.q,
      r: c.r,
      ownerId: null,
      units: 0,
      capacity: 1,
    };
  }

  // Простейшее распределение стартовых зон:
  // каждый игрок получает startCells клеток в своём углу.
  // Для симметрии берём углы правильного шестиугольника.
  const corners = [
    { q: spec.radius, r: 0 },
    { q: -spec.radius, r: 0 },
    { q: 0, r: spec.radius },
    { q: 0, r: -spec.radius },
    { q: spec.radius, r: -spec.radius },
    { q: -spec.radius, r: spec.radius },
  ];

  playerIds.forEach((pid, i) => {
    const corner = corners[i % corners.length];
    // Стартовая клетка + соседи, пока не наберём startCells
    const startKeys = [key(corner)];
    // Просто берём клетки по спирали вокруг угла (упрощённо — по близости)
    const sorted = coords
      .map((c) => ({ c, d: Math.abs(c.q - corner.q) + Math.abs(c.r - corner.r) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, spec.startCells);

    for (const { c } of sorted) {
      const k = key(c);
      hexes[k].ownerId = pid;
      hexes[k].units = 1;
    }
  });

  return hexes;
}