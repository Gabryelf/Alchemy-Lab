// src/components/Board.tsx
import { useMemo } from 'react';
import {
  key,
  neighbors,
  type GameAction,
  type GameState,
} from '@antiyoy/engine';
import { HexCell } from './HexCell.js';
import { fitLayout, hexToPixel } from '../game/hexGeometry.js';

const VIEW_W = 900;
const VIEW_H = 700;

export interface BoardProps {
  state: GameState;
  selected: { q: number; r: number } | null;
  onSelect: (pos: { q: number; r: number } | null) => void;
  onAction: (action: GameAction) => void;
}

export function Board({ state, selected, onSelect, onAction }: BoardProps) {
  const hexList = useMemo(() => Object.values(state.hexes), [state.hexes]);

  const layout = useMemo(
    () => fitLayout(hexList.map((h) => ({ q: h.q, r: h.r })), VIEW_W, VIEW_H),
    [hexList],
  );

  // Множество валидных целей атаки/перемещения от выбранной клетки
  const validTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    const from = state.hexes[key(selected)];
    if (!from || from.ownerId !== state.currentPlayerId || from.units === 0) {
      return new Set<string>();
    }
    const set = new Set<string>();
    for (const n of neighbors(selected)) {
      const k = key(n);
      const h = state.hexes[k];
      if (!h) continue;
      // своя клетка: можно, если не переполнится
      if (h.ownerId === state.currentPlayerId) {
        if (from.units + h.units <= h.capacity) set.add(k);
      } else {
        // атака допустима всегда (шлём 1 юнит)
        set.add(k);
      }
    }
    return set;
  }, [selected, state]);

  function handleClick(hex: { q: number; r: number }) {
    const k = key(hex);
    const clicked = state.hexes[k];

    // Если уже есть выбранная клетка и клик по валидной цели — делаем ход
    if (selected && validTargets.has(k)) {
      onAction({ type: 'move', from: selected, to: { q: hex.q, r: hex.r } });
      onSelect(null);
      return;
    }

    // Клик по своей клетке — выбираем
    if (clicked.ownerId === state.currentPlayerId) {
      // Повторный клик по выбранной — снять выделение
      if (selected && selected.q === hex.q && selected.r === hex.r) {
        onSelect(null);
      } else {
        onSelect({ q: hex.q, r: hex.r });
      }
      return;
    }

    // Клик по чужой/пустой без выбора — снимаем выбор
    onSelect(null);
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      width="100%"
      height="auto"
      style={{ display: 'block', maxHeight: '75vh', background: '#0e1116' }}
    >
      {hexList.map((h) => {
        const { x, y } = hexToPixel({ q: h.q, r: h.r }, layout);
        const owner = state.players.find((p) => p.id === h.ownerId);
        const k = key(h);
        return (
          <HexCell
            key={k}
            hex={h}
            cx={x}
            cy={y}
            size={layout.size * 0.95}
            ownerColorIndex={owner ? owner.colorIndex : null}
            isSelected={!!selected && selected.q === h.q && selected.r === h.r}
            isAttackTarget={validTargets.has(k)}
            onClick={() => handleClick({ q: h.q, r: h.r })}
          />
        );
      })}
    </svg>
  );
}