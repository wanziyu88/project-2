import { Vector3 } from "three";
import type { CabinTree } from "./cabinGeometry";

/** Desired world-space crown lean. The host supplies only user rotation input. */
export type CabinDrag = { x: number; z: number };
export type Spring = { x: number; z: number; vx: number; vz: number };
export const MAIN_LEAN = 0.025;
export const TREE_LEAN = 0.095;
export function stepTreeSpring(s: Spring, target: CabinDrag, dt: number) {
  const duration = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0, 0.04));
  const n = Math.max(1, Math.ceil(duration * 120)),
    h = duration / n;
  for (let i = 0; i < n; i++) {
    s.vx += (54 * (target.x - s.x) - 10 * s.vx) * h;
    s.vz += (54 * (target.z - s.z) - 10 * s.vz) * h;
    s.x += s.vx * h;
    s.z += s.vz * h;
    const length = Math.hypot(s.x, s.z);
    if (length > TREE_LEAN) {
      s.x *= TREE_LEAN / length;
      s.z *= TREE_LEAN / length;
      s.vx *= 0.5;
      s.vz *= 0.5;
    }
  }
  if (Math.hypot(s.x, s.z, s.vx, s.vz) < 0.00002 && !target.x && !target.z)
    s.x = s.z = s.vx = s.vz = 0;
}

/** A continuous bend: root and load-bearing section stay fixed. */
export function bendTreePoint(
  point: Vector3,
  tree: Pick<CabinTree, "origin" | "height" | "main">,
  lean: CabinDrag,
  target = new Vector3(),
) {
  const h = Math.max(0, point.y - tree.origin[1]);
  const weight = (h * h) / tree.height;
  return target.set(
    point.x + lean.x * weight,
    point.y - h * (lean.x * lean.x + lean.z * lean.z) * 0.5,
    point.z + lean.z * weight,
  );
}
