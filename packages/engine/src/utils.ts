// src/utils.ts
import type { GameState } from './types.js';

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    hexes: Object.fromEntries(
      Object.entries(state.hexes).map(([k, h]) => [k, { ...h }]),
    ),
    money: { ...state.money },
    income: { ...state.income },
  };
}