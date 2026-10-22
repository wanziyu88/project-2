import { describe, it, expect } from "vitest";
import {
  allModules,
  nodeFor,
  NODES,
  resolveProgress,
  rigPose,
  BASE_VOLUMES,
  LID_VOLUMES,
  SIZE,
  GIRL_VOLUME,
} from "./boxHouseConfig";
import { closureConflicts, ladderConflicts } from "./closure";
describe("box house construction", () => {
  it("uses exact thresholds and rejects nonfinite progress", () => {
    expect(
      [
        0,
        0.2999,
        0.3,
        0.5999,
        0.6,
        0.9999,
        1,
        2,
        -1,
        NaN,
        Infinity,
        undefined,
      ].map(nodeFor),
    ).toEqual([0, 0, 0.3, 0.3, 0.6, 0.6, 1, 1, 0, 0, 0, 0]);
  });
  it("handles all 64 combinations without losing independently earned nodes", () => {
    for (const shell of NODES)
      for (const furniture of NODES)
        for (const details of NODES) {
          const result = resolveProgress({ shell, furniture, details });
          expect([result.shell, result.furniture, result.details]).toEqual([
            shell,
            furniture,
            details,
          ]);
          expect(result.canToggle).toBe(shell >= 0.6);
          expect(result.complete).toBe(
            shell === 1 && furniture === 1 && details === 1,
          );
          if (shell === 0 && (details > 0 || furniture > 0))
            expect(result.waiting.length).toBeGreaterThan(0);
        }
    expect(resolveProgress(allModules(1)).waiting).toEqual([]);
  });
});
describe("hinged box clearances", () => {
  it("keeps mounted lid shelves clear of base furniture through the sweep", () => {
    for (let angle = 0; angle <= 100; angle += 0.5)
      expect(closureConflicts(angle), `angle ${angle}`).toEqual([]);
  });
  it("preserves at least a tenth unit of vertical clearance when closed", () => {
    const top = Math.max(
      ...BASE_VOLUMES.filter((v) => v.name !== "girl").map(
        (v) => v.center[1] + v.size[1] / 2,
      ),
    );
    const bottom = Math.min(
      ...LID_VOLUMES.map((v) => SIZE.hingeY + v.center[1] - v.size[1] / 2),
    );
    expect(top).toBeLessThanOrEqual(0.88);
    expect(bottom - top).toBeGreaterThanOrEqual(0.1);
    // The seated resident is in the aperture, not underneath either side shelf.
    expect(GIRL_VOLUME.center[1] + GIRL_VOLUME.size[1] / 2).toBeLessThan(
      SIZE.hingeY - 0.05,
    );
  });
  it("folds and retracts the ladder before the lid starts closing", () => {
    expect(rigPose(0).angle).toBe(0);
    expect(rigPose(1).angle).toBeCloseTo((100 * Math.PI) / 180);
    expect(rigPose(0.72).ladderRoot).toBe(-Math.PI);
    expect(rigPose(0.72).ladderFold).toBe(-Math.PI);
    expect(rigPose(0.94).ladderFold).toBeCloseTo(-Math.PI);
    for (let i = 0; i < 100; i++)
      expect(rigPose(i / 100).angle).toBeLessThanOrEqual(
        rigPose((i + 1) / 100).angle,
      );
  });
  it("takes the folded ladder over the front rim and never through furniture or floor", () => {
    for (let step = 0; step <= 1000; step++)
      expect(ladderConflicts(step / 1000), `ladder ${step}`).toEqual([]);
  });
});
