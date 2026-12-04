// src/game/useGame.ts
import { useCallback, useMemo, useState } from 'react';
import {
  applyAction,
  createGame,
  type GameAction,
  type GameState,
  type Player,
} from '@antiyoy/engine';

export interface GameConfig {
  players: Player[];
  radius?: number;
  startCells?: number;
}

export interface UseGameApi {
  state: GameState;
  /** Применить действие. Возвращает true при успехе. */
  dispatch: (action: GameAction) => boolean;
  /** Последняя ошибка (для тоста). */
  lastError: string | null;
  /** Сбросить партию. */
  reset: () => void;
}

const DEFAULT_PLAYERS: Player[] = [
  { id: 'p1', name: 'Игрок 1', colorIndex: 0, isBot: false },
  { id: 'p2', name: 'Игрок 2', colorIndex: 1, isBot: false },
];

export function useGame(config?: GameConfig): UseGameApi {
  const initial = useMemo(
    () => createGame({
      players: config?.players ?? DEFAULT_PLAYERS,
      radius: config?.radius ?? 4,
      startCells: config?.startCells ?? 3,
    }),
    // конфиг фиксируем при монтировании; сброс — через reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [state, setState] = useState<GameState>(initial);
  const [lastError, setLastError] = useState<string | null>(null);

  const dispatch = useCallback((action: GameAction) => {
    let success = false;
    setState((prev) => {
      const result = applyAction(prev, action);
      if (result.ok) {
        success = true;
        setLastError(null);
        return result.state;
      }
      setLastError(result.error ?? 'unknown error');
      return prev;
    });
    return success;
  }, []);

  const reset = useCallback(() => {
    setState(createGame({
      players: config?.players ?? DEFAULT_PLAYERS,
      radius: config?.radius ?? 4,
      startCells: config?.startCells ?? 3,
    }));
    setLastError(null);
  }, [config]);

  return { state, dispatch, lastError, reset };
}