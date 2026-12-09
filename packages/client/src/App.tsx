import { useCallback, useState } from 'react';
import { useAuth } from './auth/useAuth.js';
import { AuthScreen } from './components/AuthScreen.js';
import { useSocketGame } from './game/useSocketGame.js';
import { Board } from './components/Board.js';
import { Hud } from './components/Hud.js';
import { Lobby } from './components/Lobby.js';

export function App() {
  const auth = useAuth();
  if (!auth.user) return <AuthScreen auth={auth} />;
  return <GameRoot auth={auth} />;
}

function GameRoot({ auth }: { auth: ReturnType<typeof useAuth> }) {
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

  const inGame =
    state !== null &&
    state.players.length === 2 &&
    (lobby.kind === 'created' || lobby.kind === 'joined');

  if (!inGame) {
    return (
      <div>
        <div style={{ padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #20262e' }}>
          <span>👤 {auth.user?.name} (rating: {auth.user?.rating})</span>
          <button onClick={auth.logout} style={{ background: 'transparent', border: '1px solid #2a313a', color: '#e6edf3', padding: '6px 12px', borderRadius: 6, cursor: 'pointer' }}>Выйти</button>
        </div>
        <Lobby lobby={lobby} connected={connected} onCreate={createRoom} onJoin={joinRoom} />
      </div>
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