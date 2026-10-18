import { describe, expect, it } from "vitest";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  HALF_X,
  HALF_Z,
  WATER_LEVEL,
  WATER_SEGMENTS,
  terrainHeight,
  waterSideProfile,
  waterMotionMask,
  MAX_RIPPLE_DISPLACEMENT,
} from "./habitat";
import { surfaceGeometry } from "./IslandWater";
import { waterSideGeometry } from "./waterGeometry";
import { animatedWaterHeight, type WaterEvent } from "./waterDynamics";
import { surfaceRaycast } from "./waterPicking";

describe("continuous colored water volume", () => {
  it("joins every top vertex exactly to the side and buries the lower seam", () => {
    const top = surfaceGeometry(),
      side = waterSideGeometry();
    const topPositions = top.getAttribute("position"),
      sidePositions = side.getAttribute("position");
    const topAnchors = top.getAttribute("waterAnchor"),
      sideAnchors = side.getAttribute("waterAnchor");
    const profile = side.getAttribute("waterProfile");
    for (let segment = 0; segment < WATER_SEGMENTS; segment++) {
      const topIndex = topPositions.count - WATER_SEGMENTS + segment;
      expect(
        new Vector3()
          .fromBufferAttribute(topPositions, topIndex)
          .distanceTo(
            new Vector3().fromBufferAttribute(sidePositions, segment),
          ),
      ).toBeLessThan(0.00001);
      expect(topAnchors.getX(topIndex)).toBe(sideAnchors.getX(segment));
      expect(topAnchors.getY(topIndex)).toBe(sideAnchors.getY(segment));
      expect(profile.getX(segment)).toBe(1);
      const bottom = sidePositions.count - WATER_SEGMENTS + segment;
      expect(profile.getX(bottom)).toBe(0);
      expect(sidePositions.getY(bottom)).toBeLessThan(
        terrainHeight(sidePositions.getX(bottom), sidePositions.getZ(bottom)),
      );
    }
    const indices = side.index!;
    const first = new Vector3().fromBufferAttribute(
      sidePositions,
      indices.getX(0),
    );
    const second = new Vector3().fromBufferAttribute(
      sidePositions,
      indices.getX(1),
    );
    const third = new Vector3().fromBufferAttribute(
      sidePositions,
      indices.getX(2),
    );
    expect(second.sub(first).cross(third.sub(first)).x).toBeGreaterThan(0);
    top.dispose();
    side.dispose();
  });
  it("moves an arriving crest at the edge without moving the opposite edge or sand joint", () => {
    const events: WaterEvent[] = [
      {
        start: [HALF_X - 0.2, -0.15],
        end: [HALF_X - 0.2, 0.15],
        time: 0,
        strength: 1,
      },
    ];
    const displacements = Array.from(
      { length: 169 },
      (_, index) =>
        animatedWaterHeight(HALF_X, 0, index / 60, events) - WATER_LEVEL,
    );
    expect(Math.max(...displacements)).toBeGreaterThan(0.02);
    expect(Math.min(...displacements)).toBeLessThan(-0.008);
    expect(Math.max(...displacements.map(Math.abs))).toBeLessThan(0.055);
    expect(animatedWaterHeight(-HALF_X, 0, 0.2, events)).toBeCloseTo(
      WATER_LEVEL,
      8,
    );
    expect(animatedWaterHeight(HALF_X, 0, 2.8, events)).toBe(WATER_LEVEL);
    expect(waterSideProfile(1, WATER_LEVEL - 1)[0]).toBe(0);
    expect(waterMotionMask(0, 0)).toBe(0);
  });
  it("limits overlapping waves and remains periodic across the wrap seam", () => {
    const events = Array.from(
      { length: 36 },
      () =>
        ({
          start: [HALF_X - 0.2, -0.1],
          end: [HALF_X - 0.2, 0.1],
          time: 0,
          strength: 1,
        }) as WaterEvent,
    );
    for (let sample = 0; sample < 180; sample++) {
      const time = sample / 60;
      const first = animatedWaterHeight(HALF_X, 0, time, events);
      const last = animatedWaterHeight(
        HALF_X * Math.cos(2 * Math.PI),
        HALF_Z * Math.sin(2 * Math.PI),
        time,
        events,
      );
      expect(first).toBeCloseTo(last, 10);
      expect(Math.abs(first - WATER_LEVEL)).toBeLessThan(
        MAX_RIPPLE_DISPLACEMENT * 0.75,
      );
    }
  });
  it("picks the displaced surface and rejects dry land and side-on rays", () => {
    const geometry = surfaceGeometry(),
      material = new MeshBasicMaterial();
    const mesh = new Mesh(geometry, material);
    const sampleHeight = (positionX: number, positionZ: number) =>
      WATER_LEVEL + 0.05 * waterMotionMask(positionX, positionZ);
    mesh.raycast = surfaceRaycast(sampleHeight);
    mesh.position.y = -0.3;
    mesh.updateMatrixWorld();
    const raycaster = new Raycaster(
      new Vector3(2.9, 2, 0),
      new Vector3(0, -1, 0),
    );
    const hits = raycaster.intersectObject(mesh);
    expect(hits).toHaveLength(1);
    expect(hits[0].point.y).toBeCloseTo(sampleHeight(2.9, 0) - 0.3, 5);
    raycaster.set(new Vector3(0, 2, 0), new Vector3(0, -1, 0));
    expect(raycaster.intersectObject(mesh)).toHaveLength(0);
    raycaster.set(new Vector3(5, -0.5, 0), new Vector3(-1, 0, 0));
    expect(raycaster.intersectObject(mesh)).toHaveLength(0);
    geometry.dispose();
    material.dispose();
  });
});
