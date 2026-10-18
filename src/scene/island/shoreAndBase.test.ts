import { describe, expect, it } from "vitest";
import {
  BOTTOM,
  HALF_X,
  HALF_Z,
  SAND_ROUND_HEIGHT,
  WATER_CONTACT_GAP,
  sandProfile,
  sandSidePoint,
  terrainHeight,
} from "./habitat";
import { animatedWaterHeight, type WaterEvent } from "./waterDynamics";

describe("rounded sand base and responsive shoreline", () => {
  it("turns smoothly into a flat closed underside without raising the seabed", () => {
    const top = BOTTOM + SAND_ROUND_HEIGHT;
    let lastScale = Infinity,
      lastY = Infinity;
    for (let i = 0; i <= 240; i++) {
      const [scale, y] = sandProfile(top - i / 1000);
      expect(scale).toBeLessThanOrEqual(lastScale + 1e-9);
      expect(y).toBeLessThanOrEqual(lastY + 1e-9);
      expect(y).toBeGreaterThanOrEqual(BOTTOM - 1e-9);
      lastScale = scale;
      lastY = y;
    }
    const a = sandProfile(top - 0.00001),
      b = sandProfile(top),
      c = sandProfile(top + 0.00001);
    expect((b[0] - a[0]) / (b[1] - a[1])).toBeCloseTo(
      (c[0] - b[0]) / (c[1] - b[1]),
      3,
    );
    const nearBottom = sandProfile(BOTTOM + 0.00001),
      bottom = sandProfile(BOTTOM);
    expect(
      Math.abs((nearBottom[1] - bottom[1]) / (nearBottom[0] - bottom[0])),
    ).toBeLessThan(0.001);
    expect(sandSidePoint(0, BOTTOM)[1]).toBe(BOTTOM);
    expect(sandSidePoint(0, BOTTOM)[0]).toBeCloseTo(
      sandSidePoint(2 * Math.PI, BOTTOM)[0],
      10,
    );
  });

  it("advances and retreats at each shoreline sector then returns to its original contact", () => {
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5, 0.7, 2.4]) {
      const contact = (time: number, events: WaterEvent[]) => {
        let lo = 0,
          hi = 1;
        for (let i = 0; i < 30; i++) {
          const r = (lo + hi) / 2,
            x = HALF_X * r * Math.cos(angle),
            z = HALF_Z * r * Math.sin(angle);
          if (
            terrainHeight(x, z) >
            animatedWaterHeight(x, z, time, events) - WATER_CONTACT_GAP
          )
            lo = r;
          else hi = r;
        }
        return (lo + hi) / 2;
      };
      const resting = contact(0, []);
      const x = HALF_X * (resting + 0.04) * Math.cos(angle);
      const z = HALF_Z * (resting + 0.04) * Math.sin(angle);
      const events: WaterEvent[] = [
        { start: [x, z], end: [x + 0.03, z + 0.03], time: 0, strength: 1 },
      ];
      const shifts = Array.from(
        { length: 100 },
        (_, i) => contact(i / 60, events) - resting,
      );
      expect(Math.min(...shifts)).toBeLessThan(-0.001);
      expect(Math.max(...shifts)).toBeGreaterThan(0.001);
      expect(Math.max(...shifts.map(Math.abs)) * HALF_X).toBeLessThan(0.06);
      expect(contact(2.8, events)).toBeCloseTo(resting, 8);
      expect(animatedWaterHeight(0, 0, 0.2, events)).toBeLessThan(
        terrainHeight(0, 0),
      );
    }
  });
});
