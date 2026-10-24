import { describe, expect, it } from "vitest";
import {
  CABIN_NODES,
  CABIN_PALETTE,
  cabinNode,
  FULL_CABIN,
  resolveCabin,
} from "./cabinState";
import {
  DECK_Y,
  groundHeight,
  LANDING,
  mainCrowns,
  ROOF_BOUNDS,
  stairSteps,
  STAIR_COUNT,
  STAIR_THICKNESS,
  STAIR_RISE,
  TERRAIN_BOTTOM,
  TERRAIN_X,
  TERRAIN_Z,
  terrainOutline,
  groundNormal,
  forestTrees,
} from "./cabinLayout";
import { buildCabin } from "./cabinGeometry";
import { Vector3 } from "three";
import {
  bendTreePoint,
  MAIN_LEAN,
  TREE_LEAN,
  stepTreeSpring,
} from "./treeMotion";
import { birdPose, squirrelPose, PERCH } from "./wildlifePaths";

describe("independent cabin construction", () => {
  it("uses exact thresholds and contains invalid input", () => {
    for (const [value, expected] of [
      [-0.4, 0],
      [0, 0],
      [0.29999, 0],
      [0.3, 0.3],
      [0.59999, 0.3],
      [0.6, 0.6],
      [0.99999, 0.6],
      [1, 1],
      [2, 1],
      [NaN, 0],
      [Infinity, 0],
      [-Infinity, 0],
    ])
      expect(cabinNode(value)).toBe(expected);
  });
  it("preserves earned input and resolves all 256 combinations without floating modules", () => {
    let checked = 0;
    for (const forest of CABIN_NODES)
      for (const house of CABIN_NODES)
        for (const stairs of CABIN_NODES)
          for (const details of CABIN_NODES) {
            const input = { forest, house, stairs, details };
            const s = resolveCabin(input);
            expect(s.nodes).toEqual(input);
            expect(input).toEqual({ forest, house, stairs, details });
            expect(s.house).toBe(forest >= 0.3 ? house : 0);
            expect(s.stairs).toBe(forest >= 0.3 && house >= 0.3 ? stairs : 0);
            expect(s.platformDetails).toBe(
              forest >= 0.3 && house >= 0.6 ? details : 0,
            );
            expect(s.warmWindows).toBe(
              forest >= 0.3 && house >= 0.6 && details === 1,
            );
            expect(s.wildlifeVisible).toBe(forest >= 0.6 && details >= 0.6);
            expect(s.wildlifeMotion).toBe(forest >= 0.6 && details === 1);
            checked++;
          }
    expect(checked).toBe(256);
  });
  it("connects regular stair rises to a landing that overlaps the deck", () => {
    expect(stairSteps).toHaveLength(STAIR_COUNT);
    const first = stairSteps[0],
      last = stairSteps.at(-1)!;
    expect(
      first.top - STAIR_THICKNESS - groundHeight(first.x, first.z),
    ).toBeGreaterThanOrEqual(-0.01);
    expect(first.top - groundHeight(first.x, first.z)).toBeLessThan(0.15);
    expect(last.top).toBe(DECK_Y);
    expect(last.x).toBeCloseTo(LANDING.x);
    expect(last.z).toBeCloseTo(LANDING.z);
    expect(LANDING.x - LANDING.width / 2).toBeLessThan(1.6);
    for (let i = 1; i < stairSteps.length; i++) {
      expect(stairSteps[i].top - stairSteps[i - 1].top).toBeCloseTo(STAIR_RISE);
      const gap = Math.hypot(
        stairSteps[i].x - stairSteps[i - 1].x,
        stairSteps[i].z - stairSteps[i - 1].z,
      );
      expect(gap).toBeLessThan(0.29);
    }
  });
  it("keeps crown bounding volumes clear of the roof even with a sway margin", () => {
    for (const c of mainCrowns) {
      const vertical = c.at[1] - c.scale[1] - ROOF_BOUNDS.yMax;
      const side = Math.abs(c.at[0]) - c.scale[0] - ROOF_BOUNDS.x;
      const back = ROOF_BOUNDS.zMin - (c.at[2] + c.scale[2]);
      expect(Math.max(vertical, side, back) - 0.02).toBeGreaterThanOrEqual(
        0.06 - 1e-9,
      );
    }
  });
  it("builds finite merged geometry within the scene budget", () => {
    const model = buildCabin(FULL_CABIN, CABIN_PALETTE);
    const parts = [
      ...model.body,
      ...model.trees.flatMap((t) => t.parts),
      ...model.terrain,
    ];
    let triangles = 0;
    for (const { geometry } of parts) {
      const position = geometry.getAttribute("position");
      triangles += position.count / 3;
      expect([...position.array].every(Number.isFinite)).toBe(true);
      expect(geometry.boundingSphere?.radius).toBeGreaterThan(0);
      geometry.dispose();
    }
    expect(triangles).toBeLessThan(120000);
    // Two render passes (color + shadow), plus eight leaf meshes and the shadow catcher.
    expect((parts.length + 29) * 2).toBeLessThan(150);
  });
  it("keeps continuous terrain below 35 degrees and all stair corners above it", () => {
    let min = Infinity,
      max = -Infinity,
      maxSlope = 0,
      steepest = "";
    for (let i = 0; i < 160; i++)
      for (let j = 0; j <= 80; j++) {
        const a = (i / 160) * Math.PI * 2,
          r = j / 80,
          edge = terrainOutline(a);
        const x = Math.cos(a) * TERRAIN_X * r * edge,
          z = Math.sin(a) * TERRAIN_Z * r * edge;
        const y = groundHeight(x, z);
        min = Math.min(min, y);
        max = Math.max(max, y);
        const slope = Math.acos(groundNormal(x, z).y);
        if (slope > maxSlope) {
          maxSlope = slope;
          steepest = `x=${x} z=${z}`;
        }
        if (j === 80) expect(y).toBeCloseTo(TERRAIN_BOTTOM);
      }
    expect(maxSlope, steepest).toBeLessThan((35 * Math.PI) / 180);
    expect(max - min).toBeGreaterThan(0.5);
    for (const s of stairSteps)
      for (const across of [-1, 1])
        for (const along of [-1, 1]) {
          const x =
            s.x +
            s.across.x * across * 0.29 +
            (s.across.z * along * s.depth) / 2;
          const z =
            s.z +
            s.across.z * across * 0.29 -
            (s.across.x * along * s.depth) / 2;
          expect(s.top - STAIR_THICKNESS - groundHeight(x, z)).toBeGreaterThan(
            -0.02,
          );
        }
  });
  it("settles the bounded spring and keeps roots and support tree fixed", () => {
    const spring = { x: 0, z: 0, vx: 0, vz: 0 };
    for (let i = 0; i < 120; i++)
      stepTreeSpring(
        spring,
        { x: TREE_LEAN, z: -TREE_LEAN },
        i % 3 ? 1 / 60 : 0.8,
      );
    expect(Math.hypot(spring.x, spring.z)).toBeLessThanOrEqual(
      TREE_LEAN + 1e-9,
    );
    for (let i = 0; i < 180; i++)
      stepTreeSpring(spring, { x: 0, z: 0 }, 1 / 60);
    expect(Math.hypot(spring.x, spring.z, spring.vx, spring.vz)).toBeLessThan(
      0.0001,
    );
    const main = {
      origin: [0.18, 3.35, -1.88] as [number, number, number],
      height: 3.5,
      main: true,
    };
    const root = new Vector3(0, 0.1, -0.4),
      support = new Vector3(0.1, 1.82, -1.42);
    for (const point of [root, support])
      expect(
        bendTreePoint(point, main, { x: MAIN_LEAN, z: MAIN_LEAN }),
      ).toEqual(point);
    // A conservative spherical displacement envelope against the roof box.
    for (const c of mainCrowns) {
      const center = new Vector3(...c.at);
      const distance = new Vector3(
        Math.max(0, Math.abs(center.x) - ROOF_BOUNDS.x),
        Math.max(0, center.y - ROOF_BOUNDS.yMax),
        Math.max(0, ROOF_BOUNDS.zMin - center.z, center.z - ROOF_BOUNDS.zMax),
      );
      const h = Math.max(0, c.at[1] + c.scale[1] - main.origin[1]);
      const envelope = (MAIN_LEAN * h * h) / main.height;
      expect(
        Math.max(
          distance.x - c.scale[0],
          distance.y - c.scale[1],
          distance.z - c.scale[2],
        ) - envelope,
      ).toBeGreaterThan(0.06);
    }
  });
  it("closes animal loops and clears the house, foliage and ground obstacles", () => {
    for (const [pose, duration] of [
      [squirrelPose, 18],
      [birdPose, 26],
    ] as const) {
      expect(
        pose(0).position.distanceTo(pose(duration - 0.00001).position),
      ).toBeLessThan(0.001);
      expect(
        pose(duration + 0.001).position.distanceTo(pose(0.001).position),
      ).toBeLessThan(1e-8);
    }
    for (let i = 0; i <= 520; i++) {
      const s = squirrelPose((i / 520) * 18),
        b = birdPose((i / 520) * 26);
      expect(
        s.position.y - groundHeight(s.position.x, s.position.z),
      ).toBeGreaterThanOrEqual(0.0179);
      const rocks = [
        [-1.1, 0.2, 0.25],
        [-0.85, 0.05, 0.23],
        [-0.7, 0.22, 0.21],
        [2.3, -0.2, 0.19],
        [-2, 1.7, 0.17],
      ];
      for (const [x, z, r] of rocks)
        expect(Math.hypot(s.position.x - x, s.position.z - z)).toBeGreaterThan(
          r + 0.25,
        );
      for (const step of stairSteps)
        expect(
          Math.hypot(s.position.x - step.x, s.position.z - step.z),
        ).toBeGreaterThan(0.5);
      // The full ground route stays in front of the stacked wood, including tail clearance.
      if (s.position.x > -1.95 && s.position.x < -0.7)
        expect(s.position.z).toBeGreaterThan(1.18);
      const roofDistance = Math.hypot(
        Math.max(0, Math.abs(b.position.x) - ROOF_BOUNDS.x),
        Math.max(0, b.position.y - ROOF_BOUNDS.yMax),
        Math.max(
          0,
          ROOF_BOUNDS.zMin - b.position.z,
          b.position.z - ROOF_BOUNDS.zMax,
        ),
      );
      expect(roofDistance).toBeGreaterThan(0.35);
      for (const c of mainCrowns) {
        const dx = (b.position.x - c.at[0]) / (c.scale[0] + 0.4),
          dy = (b.position.y + 0.16 - c.at[1]) / (c.scale[1] + 0.4),
          dz = (b.position.z - c.at[2]) / (c.scale[2] + 0.4);
        expect(dx * dx + dy * dy + dz * dz).toBeGreaterThan(1);
      }
      for (const tree of forestTrees) {
        const top = groundHeight(tree.x, tree.z) + tree.height * 1.09;
        // All possible horizontal tree bends are inside this expanded box.
        const separation = Math.max(
          Math.abs(b.position.x - tree.x) - tree.radius - 0.35,
          Math.abs(b.position.z - tree.z) - tree.radius - 0.35,
          b.position.y - top,
        );
        expect(separation).toBeGreaterThan(0.12);
      }
    }
    expect(birdPose(0).position).toEqual(PERCH);
  });
});
