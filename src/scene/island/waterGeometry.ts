import { BufferGeometry, Float32BufferAttribute } from "three";
import {
  HALF_X,
  HALF_Z,
  WATER_LEVEL,
  WATER_SEGMENTS,
  BOTTOM,
  bowlPoint,
  seabedBoundary,
  waterSideProfile,
} from "./habitat";

export function waterSideGeometry() {
  const geometry = new BufferGeometry();
  const vertices: number[] = [],
    normals: number[] = [],
    anchors: number[] = [],
    profiles: number[] = [],
    indices: number[] = [];
  const layers = 16;
  for (let layer = 0; layer <= layers; layer++) {
    for (let segment = 0; segment < WATER_SEGMENTS; segment++) {
      const angle = (segment / WATER_SEGMENTS) * Math.PI * 2;
      const bottom = seabedBoundary(angle)[1] - 0.005;
      const height = WATER_LEVEL + ((bottom - WATER_LEVEL) * layer) / layers;
      vertices.push(...bowlPoint(angle, height));
      anchors.push(HALF_X * Math.cos(angle), HALF_Z * Math.sin(angle));
      profiles.push(...waterSideProfile(WATER_LEVEL - bottom, height));
      const ratio = Math.max(
        0,
        Math.min(1, (WATER_LEVEL - height) / (WATER_LEVEL - BOTTOM)),
      );
      const normalX = Math.cos(angle) / HALF_X;
      const normalY = (-0.6 * ratio * (1 - ratio)) / (WATER_LEVEL - BOTTOM);
      const normalZ = Math.sin(angle) / HALF_Z;
      const length = Math.hypot(normalX, normalY, normalZ);
      normals.push(normalX / length, normalY / length, normalZ / length);
      if (layer === layers) continue;
      const current = layer * WATER_SEGMENTS + segment;
      const next = layer * WATER_SEGMENTS + ((segment + 1) % WATER_SEGMENTS);
      indices.push(
        current,
        next,
        current + WATER_SEGMENTS,
        next,
        next + WATER_SEGMENTS,
        current + WATER_SEGMENTS,
      );
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("waterAnchor", new Float32BufferAttribute(anchors, 2));
  geometry.setAttribute(
    "waterProfile",
    new Float32BufferAttribute(profiles, 2),
  );
  geometry.setAttribute(
    "waterSide",
    new Float32BufferAttribute(
      new Float32Array(vertices.length / 3).fill(1),
      1,
    ),
  );
  geometry.setAttribute(
    "uv",
    new Float32BufferAttribute(
      anchors.map(
        (value, index) => (value / (index % 2 ? HALF_Z : HALF_X) + 1) / 2,
      ),
      2,
    ),
  );
  geometry.setIndex(indices);
  return geometry;
}
