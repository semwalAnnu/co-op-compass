import { describe, expect, it } from "vitest";
import { POSITION_GAP } from "@/shared/contract";
import { collides, positionAtEnd, positionBetween, positionForIndex } from "@/lib/position";

describe("positionBetween", () => {
  it("returns the gap for an empty column", () => {
    expect(positionBetween(undefined, undefined)).toBe(POSITION_GAP);
  });
  it("places before the first item", () => {
    expect(positionBetween(undefined, 1024)).toBe(0);
  });
  it("places after the last item", () => {
    expect(positionBetween(2048, undefined)).toBe(2048 + POSITION_GAP);
  });
  it("takes the midpoint between neighbours", () => {
    expect(positionBetween(1024, 2048)).toBe(1536);
  });
  it("keeps ordering after repeated inserts at the same spot", () => {
    let after = 2048;
    const before = 1024;
    for (let i = 0; i < 30; i++) {
      const p = positionBetween(before, after);
      expect(p).toBeGreaterThan(before);
      expect(p).toBeLessThan(after);
      after = p;
    }
  });
});

describe("positionAtEnd", () => {
  it("uses the gap when the column is empty", () => {
    expect(positionAtEnd([])).toBe(POSITION_GAP);
  });
  it("goes one gap past the largest position", () => {
    expect(positionAtEnd([3072, 1024, 2048])).toBe(3072 + POSITION_GAP);
  });
});

describe("positionForIndex", () => {
  const column = [{ position: 1024 }, { position: 2048 }, { position: 3072 }];
  it("handles top, middle and bottom drops", () => {
    expect(positionForIndex(column, 0)).toBe(0);
    expect(positionForIndex(column, 1)).toBe(1536);
    expect(positionForIndex(column, 3)).toBe(4096);
  });
  it("clamps out-of-range indexes", () => {
    expect(positionForIndex(column, 99)).toBe(4096);
    expect(positionForIndex([], 2)).toBe(POSITION_GAP);
  });
});

describe("collides", () => {
  it("detects when a midpoint can no longer separate neighbours", () => {
    const a = 1024;
    const b = 1024 + Number.EPSILON * 1024;
    const mid = positionBetween(a, b);
    expect(collides([{ position: a }, { position: b }], mid)).toBe(true);
    expect(collides([{ position: 1024 }, { position: 2048 }], 1536)).toBe(false);
  });
});
