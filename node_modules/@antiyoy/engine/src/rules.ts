// src/rules.ts
import type { GameState, Hex } from './types.js';
import { neighbors, key, type Axial } from './hex.js';

export const BUILD_COST = 2;

export function getHex(state: GameState, pos: Axial): Hex | undefined {
  return state.hexes[key(pos)];
}

export function isAdjacent(a: Axial, b: Axial): boolean {
  return neighbors(a).some((n) => n.q === b.q && n.r === b.r);
}

export function isOwner(state: GameState, pos: Axial, playerId: string): boolean {
  const h = getHex(state, pos);
  return h?.ownerId === playerId;
}