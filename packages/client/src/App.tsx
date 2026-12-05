// src/App.tsx
import { useCallback, useState } from 'react';
import { key } from '@antiyoy/engine';
import { useSocketGame } from './game/useSocketGame.js';
import { Board } from './components/Board.js';
import { Hud } from './components/Hud.js';
import { Lobby } from './components/Lobby.js';

export function App() {
  const { state, lobby, connected, createRoom, joinRoom, dispatch, lastError, leaveRoom } =
    useSocketGame();
  const [selected, setSelected] = useState<{ q: number; r: number } | null>(null);

  const handleAction = useCallback(
    (a: Parameters<typeof dispatch>[0]) => {
      dispatch(a);
      if (a.type === 'endTurn') setSelected(null);
    },
    [dispatch],
  );

  // Играем, если есть состояние и в комнате ровно 2 игрока
  const inGame =
    state !== null &&
    state.players.length === 2 &&
    (lobby.kind === 'created' || lobby.kind === 'joined');

  if (!inGame) {
    return (
      <Lobby
        lobby={lobby}
        connected={connected}
        onCreate={createRoom}
        onJoin={joinRoom}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Hud
        state={state}
        selected={selected}
        onAction={handleAction}
        onReset={leaveRoom}
        lastError={lastError}
      />
      <Board
        state={state}
        selected={selected}
        onSelect={setSelected}
        onAction={handleAction}
      />
      <div style={{ padding: '8px 16px', color: '#6b7280', fontSize: 13 }}>
        Комната: <strong>{lobby.kind !== 'error' ? (lobby as any).roomId : '—'}</strong>
        {' · '}Ты: <strong>{state.players.find((p) => p.id === (lobby as any).playerId)?.name}</strong>
      </div>
    </div>
  );
}