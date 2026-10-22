import { describe, expect, it } from "vitest";
import { foldPoint, spring, stepSpring } from "./stickerPeelPhysics";

describe("Sticker Peel surface physics", () => {
  it("leaves unpeeled artwork fixed and joins the curl continuously", () => {
    expect(foldPoint(0.3, 0.1, 1, 0, 0.2, 0.04)).toEqual([
      0.3, 0.1, 0, 0, 0, 1,
    ]);
    const p = foldPoint(0.2 - 1e-7, 0.1, 1, 0, 0.2, 0.04);
    expect(p[0]).toBeCloseTo(0.2, 5);
    expect(p[2]).toBeCloseTo(0, 5);
    expect(p[5]).toBeCloseTo(1, 5);
  });
  it("rolls over to the paper back without going below the box surface", () => {
    for (let i = 0; i <= 100; i++) {
      const p = foldPoint(-i / 100, 0.1, 1, 0, 0, 0.04);
      expect(p[2]).toBeGreaterThanOrEqual(0);
      expect(p[2]).toBeLessThanOrEqual(0.08);
      expect(Math.hypot(p[3], p[4], p[5])).toBeCloseTo(1);
    }
    expect(foldPoint(-0.2, 0, 1, 0, 0, 0.04)[5]).toBe(-1);
  });
  it("settles hover, press, lift and release with finite damped motion", () => {
    for (const target of [0.25, 0.4, 1]) {
      const s = spring();
      for (let i = 0; i < 360; i++) stepSpring(s, target, 3, 0.7, 1 / 120);
      expect(s.value).toBeCloseTo(target, 4);
      s.velocity = 2;
      for (let i = 0; i < 480; i++) stepSpring(s, 0, 3.6, 0.62, 1 / 120);
      expect(s.value).toBeCloseTo(0, 4);
      expect(s.velocity).toBeCloseTo(0, 4);
    }
  });
});
