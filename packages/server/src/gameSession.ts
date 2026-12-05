// packages/server/src/gameSession.ts
import {
    applyAction,
    createGame,
    type GameAction,
    type GameState,
    type Player,
  } from '@antiyoy/engine';
  
  export class GameSession {
    readonly id: string;
    state: GameState;
    /** playerId → сокет-комната, которую слушает сервер (см. rooms.ts) */
    readonly playerIds: string[] = [];
    /** Хосты / гости — сейчас просто порядок подключения */
    readonly isHost: (playerId: string) => boolean;
  
    constructor(id: string, hostPlayer: Player) {
      this.id = id;
      this.state = createGame({
        players: [hostPlayer],
        radius: 4,
        startCells: 3,
      });
      this.playerIds.push(hostPlayer.id);
      this.isHost = (pid) => pid === hostPlayer.id;
    }
  
    get isFull(): boolean {
      return this.playerIds.length >= 2;
    }
  
    addPlayer(player: Player): { ok: true } | { ok: false; error: string } {
      if (this.isFull) return { ok: false, error: 'room is full' };
      if (this.playerIds.includes(player.id)) {
        return { ok: false, error: 'already joined' };
      }
      // Пересоздаём партию с двумя игроками — так корректнее для движка,
      // т.к. карта генерируется под количество игроков.
      this.playerIds.push(player.id);
      const players = this.state.players.concat(player);
      this.state = createGame({ players, radius: 4, startCells: 3 });
      return { ok: true };
    }
  
    applyAction(playerId: string, action: GameAction):
      | { ok: true; state: GameState }
      | { ok: false; error: string } {
      if (!this.playerIds.includes(playerId)) {
        return { ok: false, error: 'not in room' };
      }
      if (this.state.currentPlayerId !== playerId) {
        return { ok: false, error: 'not your turn' };
      }
      const result = applyAction(this.state, action);
      if (!result.ok) {
        return { ok: false, error: result.error ?? 'invalid action' };
      }
      this.state = result.state;
      return { ok: true, state: this.state };
    }
  
    removePlayer(playerId: string): void {
      const idx = this.playerIds.indexOf(playerId);
      if (idx !== -1) this.playerIds.splice(idx, 1);
    }
  }