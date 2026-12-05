// packages/server/src/rooms.ts
import { randomUUID } from 'node:crypto';
import type { Player } from '@antiyoy/engine';
import { GameSession } from './gameSession.js';

export class RoomRegistry {
  private readonly rooms = new Map<string, GameSession>();

  create(host: Player): GameSession {
    const id = this.makeRoomId();
    const session = new GameSession(id, host);
    this.rooms.set(id, session);
    return session;
  }

  get(id: string): GameSession | undefined {
    return this.rooms.get(id);
  }

  remove(id: string): void {
    this.rooms.delete(id);
  }

  /** Найти комнату, где есть свободное место (для будущего быстрого матчмейкинга) */
  findOpen(): GameSession | undefined {
    for (const room of this.rooms.values()) {
      if (!room.isFull) return room;
    }
    return undefined;
  }

  private makeRoomId(): string {
    // 6-символьный читаемый код: A-Z, 2-9
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = '';
    for (let i = 0; i < 6; i++) {
      id += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    // на всякий случай — защита от коллизий
    if (this.rooms.has(id)) return randomUUID().slice(0, 6).toUpperCase();
    return id;
  }
}