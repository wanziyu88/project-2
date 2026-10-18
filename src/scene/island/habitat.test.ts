import { describe, it, expect } from "vitest";
import {
  terrainHeight,
  sandRidge,
  waterHeight,
  waterMask,
  waterMotionMask,
  swimPosition,
  cloudPosition,
  CLOUD_PERIODS,
  rippleEnvelope,
  HALF_X,
  HALF_Z,
  WATER_LEVEL,
  BOTTOM,
  RIPPLE_LIFETIME,
  ANIMALS,
  ellipseRadius,
  ellipseDistance,
  bowlScale,
  seabedBoundary,
  MAX_RIPPLE_DISPLACEMENT,
  DOCK_POSITION,
  SEABED_DECORATIONS,
} from "./habitat";
import { GestureSession } from "./IslandInteraction";
import { surfaceGeometry } from "./IslandWater";
import { islandGeometry } from "./geometry";
import { RIPPLE_CAPACITY, STROKE_INTERVAL } from "./waterDynamics";

describe("island geometry and animation clearance", () => {
  it("keeps the foundation stable and the entire seabed thick and continuous", () => {
    for (const x of [-1.02, -0.3, 0.42])
      for (const z of [-0.87, -0.35, 0.17])
        expect(terrainHeight(x, z)).toBeCloseTo(0.25, 2);
    let minThickness = Infinity,
      maxStep = 0;
    for (let x = -HALF_X; x <= HALF_X; x += 0.025)
      for (let z = -HALF_Z; z <= HALF_Z; z += 0.025) {
        minThickness = Math.min(minThickness, terrainHeight(x, z) - BOTTOM);
        maxStep = Math.max(
          maxStep,
          Math.abs(terrainHeight(x + 0.001, z) - terrainHeight(x, z)),
          Math.abs(terrainHeight(x, z + 0.001) - terrainHeight(x, z)),
        );
      }
    expect(minThickness).toBeGreaterThan(0.3);
    expect(maxStep).toBeLessThan(0.007);
  });
  it("has physical sand ridges, undulating side walls and a curved static water surface", () => {
    const ranges = [[], [], []] as number[][];
    for (let x = -2; x <= 2; x += 0.01) {
      ranges[0].push(sandRidge(x, 1.8));
      ranges[1].push(terrainHeight(x, HALF_Z));
      ranges[2].push(waterHeight(x, 2.0));
    }
    const span = (a: number[]) => Math.max(...a) - Math.min(...a);
    expect(span(ranges[0])).toBeGreaterThan(0.065);
    expect(span(ranges[1])).toBeGreaterThan(0.065);
    expect(span(ranges[2])).toBeGreaterThan(0.04);
  });
  it("keeps resting edges level but allows bounded motion at the ellipse", () => {
    for (let sample = 0; sample < 360; sample++) {
      const angle = (sample * Math.PI) / 180;
      const positionX = HALF_X * Math.cos(angle),
        positionZ = HALF_Z * Math.sin(angle);
      expect(waterMask(positionX, positionZ)).toBe(0);
      expect(waterMotionMask(positionX, positionZ)).toBeCloseTo(0.75, 6);
      expect(waterMotionMask(positionX * 1.05, positionZ * 1.05)).toBe(0);
      expect(waterMask(positionX * 1.05, positionZ * 1.05)).toBe(0);
      expect(waterHeight(positionX, positionZ)).toBe(WATER_LEVEL);
      expect(waterMask(positionX * 0.97, positionZ * 0.97)).toBeGreaterThan(0);
    }
    expect(waterMask(0, 0)).toBe(0);
    expect(rippleEnvelope(RIPPLE_LIFETIME)).toBe(0);
    expect(rippleEnvelope(10)).toBe(0);
    expect(RIPPLE_CAPACITY * STROKE_INTERVAL).toBeGreaterThan(RIPPLE_LIFETIME);
  });
  it("builds an oval surface and a closed tapered sand bed without corner remnants", () => {
    const surface = surfaceGeometry();
    const sand = islandGeometry(true);
    const surfacePositions = surface.getAttribute("position");
    const sandPositions = sand.getAttribute("position");
    let maxSurfaceRadius = 0,
      maxSandRadius = 0,
      minSandHeight = Infinity;
    for (let vertex = 0; vertex < surfacePositions.count; vertex++) {
      maxSurfaceRadius = Math.max(
        maxSurfaceRadius,
        ellipseRadius(
          surfacePositions.getX(vertex),
          surfacePositions.getZ(vertex),
        ),
      );
    }
    for (let vertex = 0; vertex < sandPositions.count; vertex++) {
      const height = sandPositions.getY(vertex);
      maxSandRadius = Math.max(
        maxSandRadius,
        ellipseRadius(
          sandPositions.getX(vertex),
          sandPositions.getZ(vertex),
          bowlScale(height),
        ),
      );
      minSandHeight = Math.min(minSandHeight, height);
    }
    // Inspect every vertex, but avoid allocating an assertion per coordinate.
    expect(maxSurfaceRadius).toBeLessThanOrEqual(1.000001);
    expect(maxSandRadius).toBeLessThanOrEqual(1.00001);
    expect(minSandHeight).toBeGreaterThanOrEqual(BOTTOM - 0.000001);
    for (let sample = 0; sample < 360; sample++) {
      const point = seabedBoundary((sample * Math.PI) / 180);
      expect(point[1]).toBeCloseTo(terrainHeight(point[0], point[2]), 7);
      expect(
        ellipseRadius(point[0], point[2], bowlScale(point[1])),
      ).toBeCloseTo(1, 6);
    }
    surface.dispose();
    sand.dispose();
  });
  it("keeps all eight full-body envelopes clear for two complete route cycles at 60 Hz", () => {
    const issues: string[] = [];
    for (const a of ANIMALS) {
      let minFloor = Infinity,
        minWall = Infinity,
        minSurface = Infinity;
      for (let t = 0; t <= a.period * 2; t += 1 / 60) {
        const [x, y, z] = swimPosition(a.kind, t, a.lane);
        for (let j = 0; j < 16; j++) {
          const angle = (j * Math.PI) / 8,
            px = x + Math.cos(angle) * a.radius,
            pz = z + Math.sin(angle) * a.radius;
          minWall = Math.min(
            minWall,
            ellipseDistance(px, pz, bowlScale(y - a.below)),
          );
          if (a.kind !== "crab")
            minFloor = Math.min(minFloor, y - a.below - terrainHeight(px, pz));
          minSurface = Math.min(
            minSurface,
            waterHeight(px, pz) -
              MAX_RIPPLE_DISPLACEMENT * waterMotionMask(px, pz) -
              y -
              a.above,
          );
        }
      }
      if (
        minWall < 0.03 ||
        minSurface < 0.03 ||
        (a.kind !== "crab" && minFloor < 0.03)
      )
        issues.push(
          `${a.kind}${a.lane}: wall ${minWall.toFixed(3)} floor ${minFloor.toFixed(3)} surface ${minSurface.toFixed(3)}`,
        );
    }
    expect(issues).toEqual([]);
  });
  it("separates full route volumes including unrelated animation phases", () => {
    const paths = ANIMALS.map((a) =>
      Array.from({ length: 128 }, (_, i) =>
        swimPosition(a.kind, (i / 128) * a.period, a.lane),
      ),
    );
    const issues: string[] = [];
    for (let i = 0; i < ANIMALS.length; i++)
      for (let j = i + 1; j < ANIMALS.length; j++) {
        const a = ANIMALS[i],
          b = ANIMALS[j];
        let min = Infinity;
        for (const p of paths[i])
          for (const q of paths[j]) {
            const h =
              Math.hypot(p[0] - q[0], p[2] - q[2]) - a.radius - b.radius;
            const vertical = Math.max(
              p[1] - a.below - q[1] - b.above,
              q[1] - b.below - p[1] - a.above,
            );
            min = Math.min(min, Math.max(h, vertical));
          }
        if (min < 0.03)
          issues.push(
            `${a.kind}${a.lane}/${b.kind}${b.lane}: ${min.toFixed(3)}`,
          );
      }
    expect(issues).toEqual([]);
  });
  it("keeps full animal envelopes away from all four dock supports", () => {
    const supports = [-0.22, 0.22].flatMap((x) =>
      [-0.1, 0.55].map((z) => [
        DOCK_POSITION[0] + Math.cos(-0.2) * x + Math.sin(-0.2) * z,
        DOCK_POSITION[2] - Math.sin(-0.2) * x + Math.cos(-0.2) * z,
      ]),
    );
    for (const [positionX, positionZ] of supports) {
      expect(
        ellipseDistance(positionX, positionZ, bowlScale(-1.11)) - 0.055,
      ).toBeGreaterThan(0.03);
      expect(terrainHeight(positionX, positionZ)).toBeGreaterThan(-1.11);
    }
    for (const a of ANIMALS)
      for (let t = 0; t < a.period; t += 1 / 60) {
        const [x, , z] = swimPosition(a.kind, t, a.lane);
        for (const [px, pz] of supports)
          expect(Math.hypot(x - px, z - pz) - a.radius - 0.055).toBeGreaterThan(
            0.03,
          );
      }
  });
  it("keeps seabed decorations completely inside the tapered sand footprint", () => {
    for (const [positionX, positionZ] of SEABED_DECORATIONS) {
      for (let sample = 0; sample < 64; sample++) {
        const angle = (sample * Math.PI) / 32;
        const boundaryX = positionX + Math.cos(angle) * 0.2;
        const boundaryZ = positionZ + Math.sin(angle) * 0.15;
        expect(
          ellipseDistance(
            boundaryX,
            boundaryZ,
            bowlScale(terrainHeight(boundaryX, boundaryZ)),
          ),
        ).toBeGreaterThan(0.03);
      }
    }
  });
  it("closes both cloud loops continuously with canopy clearance", () => {
    for (const [i, period] of [
      [0, CLOUD_PERIODS[0]],
      [1, CLOUD_PERIODS[1]],
    ]) {
      const start = cloudPosition(i, 0),
        end = cloudPosition(i, period);
      start.forEach((v, k) => expect(v).toBeCloseTo(end[k], 8));
      for (let t = 0; t < period * 2; t += 1 / 60)
        // Include the enlarged rotated cloud quad and its vertical spread.
        expect(
          cloudPosition(i, t)[1] - (1.3 / Math.sqrt(2) + 0.11),
        ).toBeGreaterThan(2.85 + 0.15);
    }
  });
});
describe("drag ownership", () => {
  it("retains the original owner until release and cancels cleanly", () => {
    const s = new GestureSession();
    s.begin(1, true);
    expect(s.mode).toBe("water");
    s.end(1);
    expect(s.mode).toBe("idle");
    s.begin(2, false);
    expect(s.mode).toBe("rotate");
    s.cancel();
    expect(s.pointers.size).toBe(0);
    expect(s.mode).toBe("idle");
  });
  it("gives pinch priority and never resumes water with a remaining finger", () => {
    const s = new GestureSession();
    s.begin(1, true);
    s.begin(2, true);
    expect(s.mode).toBe("pinch");
    s.end(2);
    expect(s.mode).toBe("pinch");
    s.end(1);
    expect(s.mode).toBe("idle");
  });
});
