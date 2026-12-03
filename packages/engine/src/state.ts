// src/state.ts
import type { GameState, Player } from './types.js';
import { createMap } from './map.js';

export interface CreateGameOptions {
  players: Player[];
  radius?: number;
  startCells?: number;
}

export function createGame(opts: CreateGameOptions): GameState {
  const radius = opts.radius ?? 4;
  const startCells = opts.startCells ?? 3;
  const playerIds = opts.players.map((p) => p.id);

  const hexes = createMap(
    { radius, playersCount: opts.players.length, startCells },
    playerIds,
  );

  const money: Record<string, number> = {};
  const income: Record<string, number> = {};
  for (const p of opts.players) {
    money[p.id] = 5;
    income[p.id] = startCells; // стартовый доход = кол-во клеток (упрощённо)
  }

  return {
    schemaVersion: 1,
    players: opts.players,
    currentPlayerId: opts.players[0].id,
    hexes,
    money,
    income,
    turn: 1,
    winnerId: null,
    endReason: null,
  };
}