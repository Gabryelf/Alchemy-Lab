import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { GameAction, GameState } from '@antiyoy/engine';
import type { ClientToServerEvents, ServerToClientEvents } from '@antiyoy/shared';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export type LobbyState =
  | { kind: 'idle' }
  | { kind: 'creating' }
  | { kind: 'created'; roomId: string; playerId: string }
  | { kind: 'joined'; roomId: string; playerId: string }
  | { kind: 'error'; message: string };

export interface UseSocketGameApi {
  state: GameState | null;
  lobby: LobbyState;
  connected: boolean;
  createRoom: (playerName: string) => void;
  joinRoom: (roomId: string, playerName: string) => void;
  dispatch: (action: GameAction) => void;
  lastError: string | null;
  leaveRoom: () => void;
}

/**
 * URL сервера.
 * В production (Render) клиент и сервер на одном домене, но Socket.IO
 * должен явно знать про https и путь. В dev — localhost:3001.
 */
const SERVER_URL =
  typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? window.location.origin
    : 'http://localhost:3001';

export function useSocketGame(): UseSocketGameApi {
  const socketRef = useRef<GameSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [lobby, setLobby] = useState<LobbyState>({ kind: 'idle' });
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    const socket: GameSocket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      withCredentials: true,
      auth: (cb) => {
        const token = localStorage.getItem('antiyoy_token');
        cb({ token });
      },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[socket] connected', socket.id);
      setConnected(true);
      setLastError(null);
    });

    socket.on('disconnect', (reason) => {
      console.log('[socket] disconnected', reason);
      setConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('[socket] connect_error', err.message);
      setLastError(err.message);
      setConnected(false);
    });

    socket.on('game:state', (s) => setState(s));
    socket.on('game:error', ({ message }) => {
      console.warn('[socket] game:error', message);
      setLastError(message);
    });
    socket.on('room:closed', ({ reason }) => {
      setLastError(reason);
      setState(null);
      setLobby({ kind: 'idle' });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const createRoom = useCallback((playerName: string) => {
    const socket = socketRef.current;
    if (!socket) {
      setLastError('socket not initialized');
      return;
    }
    if (!socket.connected) {
      setLastError('not connected to server');
      return;
    }
    setLobby({ kind: 'creating' });
    socket.emit('room:create', { playerName }, (res) => {
      if ('error' in res) {
        setLobby({ kind: 'error', message: res.error });
      } else {
        setLobby({ kind: 'created', roomId: res.roomId, playerId: res.playerId });
      }
    });
  }, []);

  const joinRoom = useCallback((roomId: string, playerName: string) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      setLastError('not connected to server');
      return;
    }
    socket.emit('room:join', { roomId, playerName }, (res) => {
      if ('error' in res) {
        setLobby({ kind: 'error', message: res.error });
      } else {
        setState(res.state);
        setLobby({ kind: 'joined', roomId: res.roomId, playerId: res.playerId });
      }
    });
  }, []);

  const dispatch = useCallback((action: GameAction) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    if (lobby.kind !== 'created' && lobby.kind !== 'joined') return;
    socket.emit('game:action', { roomId: lobby.roomId, action });
  }, [lobby]);

  const leaveRoom = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    if (lobby.kind === 'created' || lobby.kind === 'joined') {
      socket.emit('room:leave', { roomId: lobby.roomId });
    }
    setState(null);
    setLobby({ kind: 'idle' });
  }, [lobby]);

  return useMemo(
    () => ({ state, lobby, connected, createRoom, joinRoom, dispatch, lastError, leaveRoom }),
    [state, lobby, connected, createRoom, joinRoom, dispatch, lastError, leaveRoom],
  );
}
