// packages/shared/src/protocol.ts
import type { GameAction, GameState } from '@antiyoy/engine';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  rating: number;
}

/** Данные, привязанные к сокету (в socket.data) */
export interface SocketData {
  userId: string;      // <-- вместо playerId
  userName: string;    // <-- вместо playerName
  rating: number;
  roomId?: string;
}

/** События, которые клиент шлёт серверу */
export interface ClientToServerEvents {
  'room:create': (
    payload: { playerName: string },
    ack: (res: { roomId: string; playerId: string } | { error: string }) => void,
  ) => void;
  'room:join': (
    payload: { roomId: string; playerName: string },
    ack: (
      res:
        | { roomId: string; playerId: string; state: GameState }
        | { error: string },
    ) => void,
  ) => void;
  'game:action': (payload: { roomId: string; action: GameAction }) => void;
  'room:leave': (payload: { roomId: string }) => void;
}

/** События, которые сервер шлёт клиенту */
export interface ServerToClientEvents {
  'game:state': (state: GameState) => void;
  'game:error': (payload: { message: string }) => void;
  'room:playerJoined': (payload: { playerId: string; name: string }) => void;
  'room:playerLeft': (payload: { playerId: string }) => void;
  'room:closed': (payload: { reason: string }) => void;
}
