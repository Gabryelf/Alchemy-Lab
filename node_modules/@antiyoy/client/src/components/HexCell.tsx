// src/components/HexCell.tsx
import { memo } from 'react';
import type { Hex } from '@antiyoy/engine';
import { hexCorners } from '../game/hexGeometry.js';

export const PLAYER_COLORS = [
  '#4caf50', // 0 — зелёный
  '#f44336', // 1 — красный
  '#2196f3', // 2 — синий
  '#ff9800', // 3 — оранжевый
  '#9c27b0', // 4 — фиолетовый
  '#00bcd4', // 5 — голубой
  '#e91e63', // 6 — розовый
  '#8bc34a', // 7 — лайм
];

const NEUTRAL_FILL = '#3a4048';
const NEUTRAL_STROKE = '#4a515b';

export interface HexCellProps {
  hex: Hex;
  cx: number;
  cy: number;
  size: number;
  /** Цвет владельца (или нейтральный) */
  ownerColorIndex: number | null;
  isSelected: boolean;
  isAttackTarget: boolean;
  onClick: () => void;
}

function HexCellImpl({
  hex,
  cx,
  cy,
  size,
  ownerColorIndex,
  isSelected,
  isAttackTarget,
  onClick,
}: HexCellProps) {
  const fill = ownerColorIndex === null ? NEUTRAL_FILL : PLAYER_COLORS[ownerColorIndex % 8];
  const stroke = isSelected ? '#ffffff' : isAttackTarget ? '#ffeb3b' : NEUTRAL_STROKE;
  const strokeWidth = isSelected ? 3 : isAttackTarget ? 2.5 : 1;

  return (
    <g
      onClick={onClick}
      style={{ cursor: 'pointer' }}
      data-q={hex.q}
      data-r={hex.r}
    >
      <polygon
        points={hexCorners(cx, cy, size)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {hex.units > 0 && (
        <>
          {/* Юниты рисуем кружком с числом */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.32}
            fill="#0e1116"
            stroke="#ffffff"
            strokeWidth={1.5}
            opacity={0.9}
          />
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={size * 0.42}
            fontWeight={700}
            fill="#ffffff"
            style={{ userSelect: 'none', pointerEvents: 'none' }}
          >
            {hex.units}
          </text>
        </>
      )}
    </g>
  );
}

export const HexCell = memo(HexCellImpl);