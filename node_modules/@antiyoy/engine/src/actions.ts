// src/actions.ts
import type { ApplyResult, GameAction, GameState, Hex } from './types.js';
import { getHex, isAdjacent, BUILD_COST } from './rules.js';
import { key, neighbors } from './hex.js';
import { cloneState } from './utils.js';

function fail(state: GameState, error: string): ApplyResult {
  return { ok: false, state, error };
}

function ok(state: GameState): ApplyResult {
  return { ok: true, state };
}

export function applyAction(state: GameState, action: GameAction): ApplyResult {
  if (state.winnerId) return fail(state, 'game already finished');

  switch (action.type) {
    case 'move':
      return applyMove(state, action.from, action.to);
    case 'build':
      return applyBuild(state, action.at);
    case 'endTurn':
      return applyEndTurn(state);
    case 'surrender':
      return applySurrender(state);
  }
}

function applyMove(state: GameState, from: { q: number; r: number }, to: { q: number; r: number }): ApplyResult {
  const fromHex = getHex(state, from);
  const toHex = getHex(state, to);
  if (!fromHex || !toHex) return fail(state, 'invalid hex');
  if (fromHex.ownerId !== state.currentPlayerId) return fail(state, 'not your hex');
  if (fromHex.units === 0) return fail(state, 'no units to move');
  if (!isAdjacent(from, to)) return fail(state, 'not adjacent');

  const next = cloneState(state);
  const f = next.hexes[key(from)];
  const t = next.hexes[key(to)];

  if (t.ownerId === state.currentPlayerId) {
    // Перемещение на свою клетку — объединяем, но не выше capacity
    const total = f.units + t.units;
    if (total > t.capacity) return fail(state, 'target over capacity');
    f.units -= 1;
    t.units = total;
    return ok(next);
  }

  // Атака нейтральной или вражеской территории
  // В Antiyoy атакующий отправляет 1 юнит, если у защитника 0 — захват,
  // если больше — бой. Упростим: атакующий должен иметь строго больше юнитов на from,
  // иначе бессмысленная атака (но разрешим — просто потеря юнита).
  // Здесь: атакуем ОДНИМ юнитом.
  if (f.units <= 1) {
    // Нельзя атаковать последним юнитом? В Antiyoy можно, но клетка остаётся пустой.
    // Разрешим — клетка останется с 0 юнитов, но своей.
  }

  const attackers = 1; // всегда шлём 1 юнит
  const defenders = t.units;

  if (attackers > defenders) {
    // Захват
    f.units -= 1;
    t.ownerId = state.currentPlayerId;
    t.units = attackers - defenders;
  } else if (attackers === defenders) {
    // Оба погибают, клетка остаётся у защитника с 0 юнитов
    // (если защитник — нейтрал, клетка остаётся нейтральной)
    f.units -= 1;
    t.units = 0;
  } else {
    // Атакующий умирает, защитник теряет 1
    f.units -= 1;
    t.units -= 1;
  }

  // Проверка на победу
  const check = checkVictory(next);
  if (check) return ok(check);
  return ok(next);
}

function applyBuild(state: GameState, at: { q: number; r: number }): ApplyResult {
  const h = getHex(state, at);
  if (!h) return fail(state, 'invalid hex');
  if (h.ownerId !== state.currentPlayerId) return fail(state, 'not your hex');
  if (h.units >= h.capacity) return fail(state, 'capacity full');
  if (state.money[state.currentPlayerId] < BUILD_COST) return fail(state, 'not enough money');

  const next = cloneState(state);
  next.hexes[key(at)].units += 1;
  next.money[state.currentPlayerId] -= BUILD_COST;
  return ok(next);
}

function applyEndTurn(state: GameState): ApplyResult {
  const next = cloneState(state);
  const players = next.players;
  const idx = players.findIndex((p) => p.id === next.currentPlayerId);
  const nextIdx = (idx + 1) % players.length;

  // Начисляем доход текущему игроку
  next.money[next.currentPlayerId] += next.income[next.currentPlayerId];

  next.currentPlayerId = players[nextIdx].id;
  if (nextIdx === 0) next.turn += 1;

  return ok(next);
}

function applySurrender(state: GameState): ApplyResult {
  const next = cloneState(state);
  const remaining = next.players.filter((p) => p.id !== state.currentPlayerId);
  if (remaining.length === 0) {
    next.winnerId = null;
    next.endReason = 'draw';
  } else if (remaining.length === 1) {
    next.winnerId = remaining[0].id;
    next.endReason = 'conquest';
  } else {
    // Просто убираем игрока из очереди (упрощённо)
    next.players = remaining;
    // Передаём ход
    next.currentPlayerId = remaining[0].id;
  }
  return ok(next);
}

/** Проверяет, не осталось ли только одного владельца клеток. */
function checkVictory(state: GameState): GameState | null {
  const owners = new Set<string>();
  for (const h of Object.values(state.hexes)) {
    if (h.ownerId) owners.add(h.ownerId);
  }
  if (owners.size <= 1) {
    const next = cloneState(state);
    next.winnerId = owners.size === 1 ? [...owners][0] : null;
    next.endReason = owners.size === 1 ? 'conquest' : 'draw';
    return next;
  }
  return null;
}