// src/components/Hud.tsx
import type { GameAction, GameState } from '@antiyoy/engine';

export interface HudProps {
  state: GameState;
  selected: { q: number; r: number } | null;
  onAction: (action: GameAction) => void;
  onReset: () => void;
  lastError: string | null;
}

export function Hud({ state, selected, onAction, onReset, lastError }: HudProps) {
  const current = state.players.find((p) => p.id === state.currentPlayerId);
  const money = state.money[state.currentPlayerId] ?? 0;

  const canBuild =
    !!selected &&
    state.hexes[`${selected.q},${selected.r}`]?.ownerId === state.currentPlayerId &&
    state.hexes[`${selected.q},${selected.r}`]?.units <
      state.hexes[`${selected.q},${selected.r}`]?.capacity &&
    money >= 2;

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: 12,
      alignItems: 'center',
      padding: '12px 16px',
      borderBottom: '1px solid #20262e',
    }}>
      <strong style={{ fontSize: 18 }}>
        Ход: <span style={{ color: current ? `hsl(${current.colorIndex * 60}, 60%, 60%)` : '#fff' }}>
          {current?.name ?? '—'}
        </span>
      </strong>
      <span>💰 {money}</span>
      <span>Ход №{state.turn}</span>

      <div style={{ flex: 1 }} />

      <button
        disabled={!canBuild}
        onClick={() => selected && onAction({ type: 'build', at: selected })}
        style={btnStyle(canBuild)}
        title="Построить юнит (2 💰)"
      >
        + Юнит (2)
      </button>

      <button
        onClick={() => onAction({ type: 'endTurn' })}
        style={btnStyle(true)}
        disabled={!!state.winnerId}
      >
        Завершить ход
      </button>

      <button onClick={onReset} style={btnStyle(true)}>Новая партия</button>

      {state.winnerId && (
        <span style={{ color: '#4caf50', fontWeight: 700 }}>
          🏆 {state.players.find((p) => p.id === state.winnerId)?.name} побеждает!
        </span>
      )}
      {lastError && (
        <span style={{ color: '#f44336' }}>⚠ {lastError}</span>
      )}
    </div>
  );
}

function btnStyle(enabled: boolean): React.CSSProperties {
  return {
    padding: '8px 14px',
    borderRadius: 8,
    border: '1px solid #2a313a',
    background: enabled ? '#1f6feb' : '#20262e',
    color: enabled ? '#fff' : '#6b7280',
    cursor: enabled ? 'pointer' : 'not-allowed',
    fontWeight: 600,
    fontSize: 14,
  };
}