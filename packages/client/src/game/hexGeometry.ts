// src/game/hexGeometry.ts
import type { Axial } from '@antiyoy/engine';

export interface HexLayout {
  size: number;
  originX: number;
  originY: number;
}

/** axial → пиксели центра гекса (pointy-top) */
export function hexToPixel(h: Axial, layout: HexLayout): { x: number; y: number } {
  const x = layout.size * (Math.sqrt(3) * h.q + (Math.sqrt(3) / 2) * h.r) + layout.originX;
  const y = layout.size * (1.5 * h.r) + layout.originY;
  return { x, y };
}

/** Вершины pointy-top гекса с центром в (cx, cy) */
export function hexCorners(cx: number, cy: number, size: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i + 30);
    points.push(`${cx + size * Math.cos(angle)},${cy + size * Math.sin(angle)}`);
  }
  return points.join(' ');
}

/**
 * Вычисляет layout (size + origin) так, чтобы вся карта вписалась в viewBox.
 */
export function fitLayout(
  hexes: Axial[],
  viewWidth: number,
  viewHeight: number,
  padding = 20,
): HexLayout {
  if (hexes.length === 0) {
    return { size: 20, originX: viewWidth / 2, originY: viewHeight / 2 };
  }
  // Сначала считаем "сырые" пиксели при size = 1
  const raw = hexes.map((h) => ({
    x: Math.sqrt(3) * h.q + (Math.sqrt(3) / 2) * h.r,
    y: 1.5 * h.r,
  }));
  const xs = raw.map((p) => p.x);
  const ys = raw.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const widthUnits = maxX - minX || 1;
  const heightUnits = maxY - minY || 1;

  // ширина гекса = √3 * size, высота = 2 * size
  const sizeFromW = (viewWidth - 2 * padding) / (widthUnits * Math.sqrt(3));
  const sizeFromH = (viewHeight - 2 * padding) / (heightUnits * 1.5 + 2);
  const size = Math.min(sizeFromW, sizeFromH);

  // Сдвигаем так, чтобы minX/minY ушли в padding
  const originX = padding - minX * Math.sqrt(3) * size + size * (Math.sqrt(3) / 2);
  const originY = padding - minY * 1.5 * size + size;

  return { size, originX, originY };
}