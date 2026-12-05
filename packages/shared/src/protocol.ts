import type { GameAction, GameState } from '@antiyoy/engine';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  rating: number;
}

export interface ClientToServerEvents {
  'room:create': (
    payload: { playerName: string },
    ack: (res: { roomId: string; playerId: string } | { error: string }) => void,
  ) => void;
  'room:join': (
    payload: { roomId: string; playerName: string },
    ack: (res: { roomId: string; playerId: string; state: GameState } | { error: string }) => void,
  ) => void;
  'game:action': (payload: { roomId: string; action: GameAction }) => void;
  'room:leave': (payload: { roomId: string }) => void;
}

export interface ServerToClientEvents {
  'game:state': (state: GameState) => void;
  'game:error': (payload: { message: string }) => void;
  'room:playerJoined': (payload: { playerId: string; name: string }) => void;
  'room:playerLeft': (payload: { playerId: string }) => void;
  'room:closed': (payload: { reason: string }) => void;
}

export interface SocketData {
  userId: string;
  userName: string;
  rating: number;
  roomId?: string;
}