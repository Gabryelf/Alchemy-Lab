// src/App.tsx
import { useState } from 'react';
import { useGame } from './game/useGame.js';
import { Board } from './components/Board.js';
import { Hud } from './components/Hud.js';

export function App() {
  const { state, dispatch, lastError, reset } = useGame();
  const [selected, setSelected] = useState<{ q: number; r: number } | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Hud
        state={state}
        selected={selected}
        onAction={(a) => {
          dispatch(a);
          // после endTurn выбор можно оставить, но лучше сбросить
          if (a.type === 'endTurn') setSelected(null);
        }}
        onReset={() => { reset(); setSelected(null); }}
        lastError={lastError}
      />
      <Board
        state={state}
        selected={selected}
        onSelect={setSelected}
        onAction={(a) => dispatch(a)}
      />
    </div>
  );
}