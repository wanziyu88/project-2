import type { ForestMemory } from "./forestState";

export type Impact = 1 | 2 | 3 | 4 | 5;
export const IMPACTS = [1, 2, 3, 4, 5] as const;
export const IMPACT_STYLE = {
  1: { footprint: 0.6, height: 0.1, tree: 0.6, crown: 0.65, leaf: "#dce5c8" },
  2: { footprint: 0.69, height: 0.18, tree: 0.8, crown: 0.82, leaf: "#bdd0a5" },
  3: { footprint: 0.78, height: 0.3, tree: 1, crown: 1, leaf: "#92b17e" },
  4: {
    footprint: 0.86,
    height: 0.48,
    tree: 1.25,
    crown: 1.12,
    leaf: "#658e65",
  },
  5: { footprint: 0.94, height: 0.72, tree: 1.5, crown: 1.25, leaf: "#3f6950" },
} as const;
export function impactStyle(r: Pick<ForestMemory, "impact">) {
  return IMPACT_STYLE[r.impact ?? 3];
}
export type ForestPose = {
  center: [number, number];
  width: number;
  yaw: number;
  elevation: number;
  targetY: number;
};
export const OVERVIEW_YAW = Math.PI / 4;
export const OVERVIEW_ELEVATION = Math.atan(1 / Math.sqrt(2));
export function overviewPose(
  center: [number, number],
  narrow = false,
): ForestPose {
  return {
    center: [...center],
    width: narrow ? 24 : 26,
    yaw: OVERVIEW_YAW,
    elevation: OVERVIEW_ELEVATION,
    targetY: 1.1,
  };
}
export function copyPose(p: ForestPose): ForestPose {
  return { ...p, center: [...p.center] };
}
export function interpolatePose(
  a: ForestPose,
  b: ForestPose,
  t: number,
): ForestPose {
  const v = Math.max(0, Math.min(1, t));
  const k = v * v * (3 - 2 * v);
  const lerp = (x: number, y: number) => x + (y - x) * k;
  return {
    center: [lerp(a.center[0], b.center[0]), lerp(a.center[1], b.center[1])],
    width: lerp(a.width, b.width),
    yaw: lerp(a.yaw, b.yaw),
    elevation: lerp(a.elevation, b.elevation),
    targetY: lerp(a.targetY, b.targetY),
  };
}
export function growthScale(t: number) {
  if (t <= 0) return 0.06;
  if (t >= 1) return 1;
  const x = t - 1,
    overshoot = 1.2;
  return 0.06 + 0.94 * (1 + (overshoot + 1) * x * x * x + overshoot * x * x);
}

export function forestWind(time: number, strength: number) {
  return Math.sin((time * Math.PI * 2) / 5) * 0.018 * strength;
}
