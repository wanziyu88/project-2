import { Euler, Vector3 } from "three";
import contours from "./assets/sticker-contours.json";
import type { Sticker } from "./CaseStickers";

export type Point = [number, number];
export const STICKER_STORAGE = "gridtogether.boxhouse.lid-stickers.v1";
export const RESET_STICKERS = "boxhouse-reset-lid-stickers";
export type Placement = { at: Point; order: number };
export type Placements = Record<number, Placement>;
const rectangle = (x: number, z: number, w: number, h: number): Point[] => [
  [x - w / 2, z - h / 2],
  [x + w / 2, z - h / 2],
  [x + w / 2, z + h / 2],
  [x - w / 2, z + h / 2],
];
// Union of film/frame and the four diagonally placed tapes, in hinge coordinates.
const obstacles: Point[][] = [rectangle(-0.12, 1.8, 2.66, 2.56)];
for (const x of [-1, 1])
  for (const z of [-1, 1]) {
    const angle = (-x * z * Math.PI) / 4;
    obstacles.push(
      rectangle(0, 0, 0.44, 0.156).map(([a, b]) => [
        x * 1.28 - 0.12 + a * Math.cos(angle) + b * Math.sin(angle),
        z * 1.23 + 1.8 - a * Math.sin(angle) + b * Math.cos(angle),
      ]),
    );
  }
function inside(p: Point, poly: Point[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      hit = !hit;
  }
  return hit;
}
function distance(p: Point, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function crosses(a: Point, b: Point, c: Point, d: Point) {
  const side = (p: Point, q: Point, r: Point) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
export function createPlacementConstraint(sticker: Sticker) {
  const item = contours[sticker.id],
    [x0, y0, x1, y1] = item.bounds;
  const scale = Math.min(
    sticker.size[0] / (x1 - x0),
    sticker.size[1] / (y1 - y0),
  );
  const rotation = new Euler(...sticker.rotation);
  const polygons = item.contours.map((poly) =>
    poly.map(([x, y]): Point => {
      const p = new Vector3(
        (x - (x0 + x1) / 2) * scale,
        ((y0 + y1) / 2 - y) * scale,
        0,
      ).applyEuler(rotation);
      return [p.x, p.z];
    }),
  );
  const valid = (at: Point) =>
    polygons.every((poly) => {
      const world = poly.map(([x, z]): Point => [x + at[0], z + at[1]]);
      // Inset beyond the shell bevel; rounded corner safety follows the flat top.
      if (world.some(([x, z]) => Math.abs(x) > 2.52 || z < 0.08 || z > 3.52))
        return false;
      for (const obstacle of obstacles) {
        if (
          world.some((p) => inside(p, obstacle)) ||
          obstacle.some((p) => inside(p, world))
        )
          return false;
        for (let i = 0; i < world.length; i++)
          for (let j = 0; j < obstacle.length; j++) {
            const a = world[i],
              b = world[(i + 1) % world.length],
              c = obstacle[j],
              d = obstacle[(j + 1) % obstacle.length];
            if (
              crosses(a, b, c, d) ||
              Math.min(
                distance(a, c, d),
                distance(b, c, d),
                distance(c, a, b),
                distance(d, a, b),
              ) < 0.03
            )
              return false;
          }
      }
      return true;
    });
  return {
    valid,
    move(from: Point, to: Point): Point {
      let current: Point = [...from];
      // Swept movement prevents tunnelling through the window on fast pointer events.
      const steps = Math.min(
        2000,
        Math.max(
          1,
          Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.015),
        ),
      );
      const dx = (to[0] - from[0]) / steps,
        dz = (to[1] - from[1]) / steps;
      for (let i = 0; i < steps; i++) {
        const next: Point = [current[0] + dx, current[1] + dz];
        if (valid(next)) current = next;
        else {
          const horizontal: Point = [current[0] + dx, current[1]];
          if (valid(horizontal)) current = horizontal;
          const vertical: Point = [current[0], current[1] + dz];
          if (valid(vertical)) current = vertical;
        }
      }
      return current;
    },
  };
}
export function readPlacements(): Placements {
  try {
    const data = JSON.parse(localStorage.getItem(STICKER_STORAGE) || "null");
    if (
      data?.version !== 1 ||
      !data.positions ||
      typeof data.positions !== "object"
    )
      return {};
    return Object.fromEntries(
      Object.entries(data.positions).filter(([, value]) => {
        const v = value as Placement;
        return (
          v &&
          Array.isArray(v.at) &&
          v.at.length === 2 &&
          v.at.every(Number.isFinite) &&
          Number.isFinite(v.order) &&
          v.order >= 0 &&
          v.order < 100000
        );
      }),
    ) as Placements;
  } catch {
    return {};
  }
}
