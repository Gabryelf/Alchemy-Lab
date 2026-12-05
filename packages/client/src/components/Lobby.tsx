// packages/client/src/components/Lobby.tsx
import { useState } from 'react';
import type { LobbyState } from '../game/useSocketGame.js';

export interface LobbyProps {
  lobby: LobbyState;
  connected: boolean;
  onCreate: (name: string) => void;
  onJoin: (roomId: string, name: string) => void;
}

export function Lobby({ lobby, connected, onCreate, onJoin }: LobbyProps) {
  const [name, setName] = useState('Игрок');
  const [code, setCode] = useState('');

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      height: '100%',
      padding: 24,
    }}>
      <h1 style={{ margin: 0 }}>Antiyoy</h1>
      <p style={{ color: connected ? '#4caf50' : '#f44336', margin: 0 }}>
        {connected ? '● подключено' : '○ не подключено'}
      </p>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Твоё имя"
        style={inputStyle}
      />

      <button
        onClick={() => onCreate(name)}
        disabled={!connected || lobby.kind === 'creating'}
        style={btnStyle}
      >
        Создать комнату
      </button>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Код комнаты"
          maxLength={6}
          style={{ ...inputStyle, width: 160, textTransform: 'uppercase' }}
        />
        <button
          onClick={() => onJoin(code.trim(), name)}
          disabled={!connected || code.trim().length === 0}
          style={btnStyle}
        >
          Войти
        </button>
      </div>

      {(lobby.kind === 'created' || lobby.kind === 'joined') && (
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <p style={{ fontSize: 18 }}>
            Комната: <strong style={{ letterSpacing: 2 }}>{lobby.roomId}</strong>
          </p>
          <p style={{ color: '#9aa4b2', margin: 0 }}>
            {lobby.kind === 'created'
              ? 'Ждём соперника… (передай код другу)'
              : 'Ты в комнате. Ход делает ' + (lobby.kind === 'joined' ? 'хост' : 'гость')}
          </p>
        </div>
      )}

      {lobby.kind === 'error' && (
        <p style={{ color: '#f44336' }}>⚠ {lobby.message}</p>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #2a313a',
  background: '#131820',
  color: '#e6edf3',
  fontSize: 16,
  minWidth: 260,
};

const btnStyle: React.CSSProperties = {
  padding: '10px 20px',
  borderRadius: 8,
  border: '1px solid #2a313a',
  background: '#1f6feb',
  color: '#fff',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: 15,
};