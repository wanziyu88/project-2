import { describe, expect, it } from "vitest";
import { WaterStrokeSampler } from "./waterDynamics";

describe("water drag input", () => {
  it("makes a fast stroke stronger than a slow stroke over the same distance", () => {
    const slow = new WaterStrokeSampler(),
      fast = new WaterStrokeSampler();
    slow.reset([0, 0], 0);
    fast.reset([0, 0], 0);
    const gentle = slow.move([0.5, 0], 1);
    const strong = fast.move([0.5, 0], 0.1);
    expect(gentle).not.toBeNull();
    expect(strong!.strength).toBeGreaterThan(gentle!.strength * 1.8);
    expect(strong!.strength).toBeLessThanOrEqual(1);
  });
  it("keeps consecutive emitted segments connected and flushes a short final drag", () => {
    const sampler = new WaterStrokeSampler();
    sampler.reset([0, 0], 0);
    const first = sampler.move([0.3, 0], 0.1);
    expect(sampler.move([0.4, 0.1], 0.12)).toBeNull();
    const final = sampler.flush();
    expect(final!.start).toEqual(first!.end);
    expect(final!.end).toEqual([0.4, 0.1]);
    expect(sampler.flush()).toBeNull();
  });
  it("does not bridge an excursion outside the water or emit stationary input", () => {
    const sampler = new WaterStrokeSampler();
    sampler.reset([0, 0], 0);
    expect(sampler.move([0, 0], 1)).toBeNull();
    sampler.reset();
    expect(sampler.move([2, 1], 2)).toBeNull();
    const resumed = sampler.move([2.2, 1], 2.1);
    expect(resumed!.start).toEqual([2, 1]);
    expect(resumed!.end).toEqual([2.2, 1]);
  });
});
