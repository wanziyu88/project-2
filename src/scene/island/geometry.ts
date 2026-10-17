import { HALF_X, HALF_Z, BOTTOM, terrainHeight, smoothstep } from "./habitat";
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";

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

// One closed terrain surface spans seabed, shallows and the house plateau.
export function islandGeometry(sand: boolean) {
  const vertices: number[] = [],
    colors: number[] = [];
  const nx = 180,
    nz = 144;
  const point = (i: number, j: number): Point => {
    const x = -HALF_X + (2 * HALF_X * i) / nx,
      z = -HALF_Z + (2 * HALF_Z * j) / nz;
    return [x, terrainHeight(x, z), z];
  };
  const shade = (a: Point) => {
    const wet = smoothstep(-0.22, 0.15, a[1]);
    return new Color(sand ? "#ddcfb2" : "#d6d9cb").lerp(
      new Color(sand ? "#f5ead1" : "#e4e4d8"),
      wet,
    );
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i, j + 1),
        e = point(i + 1, j + 1);
      triangle(vertices, colors, a, c, b, shade(a));
      triangle(vertices, colors, b, c, e, shade(e));
    }
  const edge: Point[] = [];
  for (let i = 0; i <= nx; i++) edge.push(point(i, 0));
  for (let j = 1; j <= nz; j++) edge.push(point(nx, j));
  for (let i = nx - 1; i >= 0; i--) edge.push(point(i, nz));
  for (let j = nz - 1; j > 0; j--) edge.push(point(0, j));
  const side = new Color(sand ? "#d2c5a7" : "#c3cbbb");
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i],
      b = edge[(i + 1) % edge.length];
    const c: Point = [a[0], BOTTOM, a[2]],
      e: Point = [b[0], BOTTOM, b[2]];
    triangle(vertices, colors, a, b, c, side);
    triangle(vertices, colors, b, e, c, side);
    triangle(vertices, colors, [0, BOTTOM, 0], c, e, side);
  }
  const geometry = finish(vertices, colors);
  // Smooth only the terrain surface; the perimeter and underside keep crisp edges.
  const normals = geometry.getAttribute("normal");
  const normal = new Vector3();
  for (let i = 0; i < nx * nz * 6; i++) {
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
      const shade = new Color(side < 0 ? "#9fd2b5" : "#73af99");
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
