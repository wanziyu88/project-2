import { describe, it, expect, vi } from "vitest";
import { createPlacementConstraint, readPlacements } from "./stickerPlacement";
import type { Sticker } from "./CaseStickers";
const sample: Sticker = {
  id: 0,
  at: [-2.05, 0.323, 1.35],
  size: [0.82, 0.7],
  rotation: [-Math.PI / 2, 0, -0.1],
};
describe("lid sticker placement", () => {
  it("checks the whole contour against window and shell", () => {
    const rule = createPlacementConstraint(sample);
    expect(rule.valid([-2.05, 1.35])).toBe(true);
    expect(rule.valid([0, 1.35])).toBe(false);
    expect(rule.valid([-2.5, 1.35])).toBe(false);
    expect(rule.valid([-1.5, 1.35])).toBe(false);
  });
  it("sweeps fast movement without crossing the window, and slides along it", () => {
    const rule = createPlacementConstraint(sample);
    const stopped = rule.move([-2.05, 1.35], [2, 1.35]);
    expect(stopped[0]).toBeLessThan(-1.4);
    expect(rule.valid(stopped)).toBe(true);
    const slide = rule.move(stopped, [0, 2.2]);
    expect(slide[1]).toBeGreaterThan(1.8);
    expect(rule.valid(slide)).toBe(true);
  });
  it("rejects malformed saved values and unsupported versions", () => {
    vi.stubGlobal("localStorage", {
      getItem: () =>
        JSON.stringify({
          version: 1,
          positions: {
            0: { at: [-2, 1], order: 1 },
            1: { at: [null, 1], order: 2 },
            2: { at: [0, 1], order: "bad" },
          },
        }),
    });
    expect(Object.keys(readPlacements())).toEqual(["0"]);
    vi.stubGlobal("localStorage", {
      getItem: () => '{"version":2,"positions":{}}',
    });
    expect(readPlacements()).toEqual({});
    vi.unstubAllGlobals();
  });
});
