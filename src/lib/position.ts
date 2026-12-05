import { POSITION_GAP } from "@/shared/contract";

export function positionBetween(before: number | undefined, after: number | undefined): number {
  if (before === undefined && after === undefined) return POSITION_GAP;
  if (before === undefined) return (after as number) - POSITION_GAP;
  if (after === undefined) return before + POSITION_GAP;
  return (before + after) / 2;
}

export function positionAtEnd(positions: number[]): number {
  if (positions.length === 0) return POSITION_GAP;
  return Math.max(...positions) + POSITION_GAP;
}

export function collides(column: { position: number }[], position: number): boolean {
  return !Number.isFinite(position) || column.some((c) => c.position === position);
}

/**
 * Position for an item dropped at `index` in `column`, where `column` is the
 * target column's items in order with the moving item already removed.
 */
export function positionForIndex(column: { position: number }[], index: number): number {
  const clamped = Math.max(0, Math.min(index, column.length));
  return positionBetween(column[clamped - 1]?.position, column[clamped]?.position);
}
