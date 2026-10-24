import { CatmullRomCurve3, Vector3 } from "three";

export const DECK_Y = 1.9;
export const STAIR_COUNT = 16;
export const STAIR_WIDTH = 0.58;
export const STAIR_THICKNESS = 0.09;
export const LANDING = { x: 1.89, z: 0.3, width: 0.66, depth: 0.52 };
const curve = new CatmullRomCurve3(
  [
    new Vector3(-0.15, 0, 2.35),
    new Vector3(0.7, 0, 2.24),
    new Vector3(1.51, 0, 1.86),
    new Vector3(1.9, 0, 1.12),
    new Vector3(LANDING.x, 0, LANDING.z),
  ],
  false,
  "centripetal",
);

export function groundHeight(x: number, z: number) {
  const a = Math.atan2(z / TERRAIN_Z, x / TERRAIN_X);
  const r = Math.hypot(x / TERRAIN_X, z / TERRAIN_Z) / terrainOutline(a);
  const hill = (cx: number, cz: number, width: number, h: number) =>
    h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / width);
  const interior =
    0.045 +
    hill(-1.75, -0.6, 1.15, 0.25) +
    hill(1.65, -1.15, 1.25, 0.22) +
    hill(0.6, 1.15, 0.8, 0.09) -
    hill(-0.8, 1.8, 0.65, 0.04) +
    0.018 * Math.sin(x * 2.1 + z * 0.6) * Math.sin(z * 1.7);
  const t = Math.max(0, Math.min(1, (r - 0.56) / 0.44));
  const blend = t * t * (3 - 2 * t);
  const surface = interior * (1 - blend) + TERRAIN_BOTTOM * blend;
  // A small, level arrival pad keeps both corners of the first tread exposed.
  const padDistance = Math.hypot(x + 0.15, z - 2.35);
  const forward = (z - 2.35) / Math.max(0.001, padDistance);
  const padWidth =
    0.7 - 0.3 * Math.max(0, forward) + 0.2 * Math.max(0, -forward);
  const pad = Math.max(0, Math.min(1, (padDistance - 0.36) / padWidth));
  const padBlend = pad * pad * (3 - 2 * pad);
  return -0.18 * (1 - padBlend) + surface * padBlend;
}

export const TERRAIN_X = 3.72;
export const TERRAIN_Z = 3.16;
export const TERRAIN_BOTTOM = -0.34;
export function terrainOutline(a: number) {
  return 1 + 0.018 * Math.sin(a * 7) + 0.012 * Math.cos(a * 11);
}
export function groundNormal(x: number, z: number, target = new Vector3()) {
  const e = 0.015;
  return target
    .set(
      groundHeight(x - e, z) - groundHeight(x + e, z),
      2 * e,
      groundHeight(x, z - e) - groundHeight(x, z + e),
    )
    .normalize();
}

const firstTreadY = groundHeight(-0.15, 2.35) + 0.115;
export const STAIR_RISE = (DECK_Y - firstTreadY) / (STAIR_COUNT - 1);

export const stairSteps = Array.from({ length: STAIR_COUNT }, (_, i) => {
  const t = i / (STAIR_COUNT - 1);
  const p = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t);
  const across = new Vector3(-tangent.z, 0, tangent.x).normalize();
  const top = i === STAIR_COUNT - 1 ? DECK_Y : firstTreadY + i * STAIR_RISE;
  return {
    x: p.x,
    z: p.z,
    top,
    across,
    yaw: Math.atan2(-across.z, across.x),
    depth: i === STAIR_COUNT - 1 ? 0.28 : 0.32,
  };
});

export const forestTrees = [
  { x: -2.63, z: 0.1, height: 2.15, radius: 0.47, kind: "fir", color: "gold" },
  {
    x: -2.47,
    z: -1.25,
    height: 3.1,
    radius: 0.58,
    kind: "fir",
    color: "apricot",
  },
  {
    x: -1.74,
    z: -2.13,
    height: 3.2,
    radius: 0.59,
    kind: "round",
    color: "mint",
  },
  { x: -0.68, z: -2.45, height: 3.4, radius: 0.48, kind: "fir", color: "gold" },
  { x: 0.65, z: -2.4, height: 3.15, radius: 0.57, kind: "fir", color: "mint" },
  {
    x: 1.72,
    z: -2.04,
    height: 3.2,
    radius: 0.63,
    kind: "round",
    color: "apricot",
  },
  { x: 2.52, z: -1.3, height: 2.65, radius: 0.5, kind: "fir", color: "gold" },
  { x: 2.72, z: -0.26, height: 1.9, radius: 0.4, kind: "round", color: "mint" },
  {
    x: -2.5,
    z: 1.3,
    height: 1.5,
    radius: 0.44,
    kind: "round",
    color: "apricot",
  },
  { x: 2.65, z: 1.05, height: 1.45, radius: 0.33, kind: "fir", color: "gold" },
] as const;

// Bounding ellipsoids stay above the roof, including the small animation envelope.
export const mainCrowns = [
  { at: [-1.2, 5.7, -1.72], scale: [1.12, 0.83, 0.85], color: "mint" },
  { at: [0.0, 5.9, -1.96], scale: [1.23, 0.87, 0.85], color: "gold" },
  { at: [1.26, 5.65, -1.9], scale: [1.1, 0.78, 0.86], color: "mint" },
  { at: [-2.01, 4.69, -1.75], scale: [0.66, 0.6, 0.69], color: "apricot" },
] as const;

export const ROOF_BOUNDS = { x: 1.24, zMin: -1.44, zMax: 0.69, yMax: 4.7 };
