import {
  HALF_X,
  HALF_Z,
  BOTTOM,
  terrainHeight,
  smoothstep,
  seabedBoundary,
  sandSidePoint,
  sandProfile,
  SAND_ROUND_HEIGHT,
} from "./habitat";
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";
import { PALETTE } from "./islandConfig";

type Point = [number, number, number];
function triangle(
  vertices: number[],
  colors: number[],
  a: Point,
  b: Point,
  c: Point,
  color: Color,
) {
  vertices.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
}
function finish(vertices: number[], colors: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function islandGeometry(sand: boolean) {
  const vertices: number[] = [],
    colors: number[] = [];
  const rings = 96,
    segments = 256;
  const perimeter = Array.from({ length: segments }, (_, index) =>
    seabedBoundary((index / segments) * Math.PI * 2),
  );
  const point = (ring: number, segment: number): Point => {
    const edge = perimeter[segment % segments];
    const positionX = (edge[0] * ring) / rings;
    const positionZ = (edge[2] * ring) / rings;
    return [positionX, terrainHeight(positionX, positionZ), positionZ];
  };
  const seabed = new Color(sand ? PALETTE.sand : "#d6d9cb");
  const shore = new Color(sand ? PALETTE.sandLight : "#e4e4d8");
  const tint = new Color();
  const shade = (a: Point) =>
    tint.copy(seabed).lerp(shore, smoothstep(-0.22, 0.15, a[1]));
  for (let ring = 0; ring < rings; ring++)
    for (let segment = 0; segment < segments; segment++) {
      const inner = point(ring, segment);
      const outer = point(ring + 1, segment);
      const nextInner = point(ring, segment + 1);
      const nextOuter = point(ring + 1, segment + 1);
      triangle(vertices, colors, inner, nextOuter, outer, shade(outer));
      if (ring > 0)
        triangle(vertices, colors, inner, nextInner, nextOuter, shade(inner));
    }
  const surfaceVertexCount = vertices.length / 3;
  const side = new Color(sand ? PALETTE.sandSide : "#c3cbbb");
  for (let segment = 0; segment < segments; segment++) {
    const angle = (segment / segments) * Math.PI * 2;
    const nextAngle = ((segment + 1) / segments) * Math.PI * 2;
    const edge = perimeter[segment];
    const nextEdge = perimeter[(segment + 1) % segments];
    const layerHeight = (height: number, layer: number) =>
      layer <= 8
        ? height + ((BOTTOM + SAND_ROUND_HEIGHT - height) * layer) / 8
        : BOTTOM + SAND_ROUND_HEIGHT * (1 - (layer - 8) / 12);
    for (let layer = 0; layer < 20; layer++) {
      const upper = sandSidePoint(angle, layerHeight(edge[1], layer));
      const nextUpper = sandSidePoint(
        nextAngle,
        layerHeight(nextEdge[1], layer),
      );
      const lower = sandSidePoint(angle, layerHeight(edge[1], layer + 1));
      const nextLower = sandSidePoint(
        nextAngle,
        layerHeight(nextEdge[1], layer + 1),
      );
      triangle(vertices, colors, upper, nextUpper, lower, side);
      triangle(vertices, colors, nextUpper, nextLower, lower, side);
    }
  }
  const sideVertexEnd = vertices.length / 3;
  for (let segment = 0; segment < segments; segment++)
    triangle(
      vertices,
      colors,
      [0, BOTTOM, 0],
      sandSidePoint((segment / segments) * Math.PI * 2, BOTTOM),
      sandSidePoint(((segment + 1) / segments) * Math.PI * 2, BOTTOM),
      side,
    );
  const geometry = finish(vertices, colors);
  const normals = geometry.getAttribute("normal");
  const normal = new Vector3();
  for (let i = 0; i < surfaceVertexCount; i++) {
    const x = vertices[i * 3],
      z = vertices[i * 3 + 2],
      step = 0.002;
    const dx =
      (terrainHeight(x + step, z) - terrainHeight(x - step, z)) / (2 * step);
    const dz =
      (terrainHeight(x, z + step) - terrainHeight(x, z - step)) / (2 * step);
    normal.set(-dx, 1, -dz).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  for (let vertex = surfaceVertexCount; vertex < sideVertexEnd; vertex++) {
    const positionX = vertices[vertex * 3];
    const height = vertices[vertex * 3 + 1];
    const positionZ = vertices[vertex * 3 + 2];
    const angle = Math.atan2(positionZ / HALF_Z, positionX / HALF_X);
    // Invert the rounded profile's height to evaluate its tangent.
    let lo = BOTTOM,
      hi = Math.max(height, BOTTOM + SAND_ROUND_HEIGHT);
    for (let step = 0; step < 20; step++) {
      const mid = (lo + hi) / 2;
      if (sandProfile(mid)[1] < height) lo = mid;
      else hi = mid;
    }
    const h = (lo + hi) / 2;
    const before = sandProfile(Math.max(BOTTOM, h - 0.00001));
    const after = sandProfile(h + 0.00001);
    const dy = after[1] - before[1],
      ds = after[0] - before[0];
    normal
      .set(
        height <= BOTTOM + 0.000001 ? 0 : (dy * Math.cos(angle)) / HALF_X,
        -ds,
        height <= BOTTOM + 0.000001 ? 0 : (dy * Math.sin(angle)) / HALF_Z,
      )
      .normalize();
    normals.setXYZ(vertex, normal.x, normal.y, normal.z);
  }
  const uv: number[] = [];
  for (let i = 0; i < vertices.length; i += 3)
    uv.push(
      (vertices[i] + HALF_X) / (2 * HALF_X),
      (vertices[i + 2] + HALF_Z) / (2 * HALF_Z),
    );
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geometry;
}

export function palmLeafGeometry() {
  const vertices: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 6; i++) {
    const point = (n: number, side: number): Point => {
      const t = n / 6;
      return [
        t * 1.12,
        Math.sin(t * Math.PI) * 0.22 - t * t * 0.38 + (side === 0 ? 0.055 : 0),
        Math.sin(t * Math.PI) * 0.19 * side,
      ];
    };
    for (const side of [-1, 1]) {
      const shade = new Color(side < 0 ? "#9fbe77" : "#5c8e50");
      triangle(
        vertices,
        colors,
        point(i, 0),
        point(i + 1, 0),
        point(i, side),
        shade,
      );
      triangle(
        vertices,
        colors,
        point(i, side),
        point(i + 1, 0),
        point(i + 1, side),
        shade,
      );
    }
  }
  return finish(vertices, colors);
}

export function segmentTransform(a: Point, b: Point) {
  const start = new Vector3(...a),
    end = new Vector3(...b);
  return {
    midpoint: start.clone().add(end).multiplyScalar(0.5),
    length: start.distanceTo(end),
    direction: end.sub(start).normalize(),
  };
}
