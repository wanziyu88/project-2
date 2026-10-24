import { CatmullRomCurve3, Vector3 } from "three";
import { groundHeight } from "./cabinLayout";

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const PERCH = v(-2.65, 3.695, -1.6);
export const squirrelPath = new CatmullRomCurve3(
  [
    v(-1.25, 0, 1.27),
    v(-0.73, 0, 1.36),
    v(-0.64, 0, 1.84),
    v(-0.97, 0, 2.12),
    v(-1.43, 0, 2.02),
    v(-1.5, 0, 1.56),
  ],
  true,
  "centripetal",
);
export const birdPath = new CatmullRomCurve3(
  [
    PERCH,
    v(-3.4, 4.35, -1.7),
    v(-3.7, 4.8, 0.8),
    v(-2.5, 4.8, 2.8),
    v(0, 4.5, 3.2),
    v(2.6, 4.7, 2.6),
    v(3.7, 4.9, 0.2),
    v(3.5, 5.2, -2.9),
    v(0, 5.2, -3.6),
    v(-3.2, 4.65, -3.1),
    v(-3.4, 4.2, -1.9),
    PERCH,
  ],
  false,
  "centripetal",
);
squirrelPath.arcLengthDivisions = 500;
birdPath.arcLengthDivisions = 700;
squirrelPath.updateArcLengths();
birdPath.updateArcLengths();
const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (t: number, duration: number) =>
  ((t % duration) + duration) % duration;
export function squirrelPose(time: number, animate = true) {
  const cycle = animate ? wrap(time, 18) : 0;
  const moving = cycle >= 4;
  const t = moving ? (cycle - 4) / 14 : 0;
  const u = smooth(t);
  const position = squirrelPath.getPointAt(u);
  const tangent = squirrelPath.getTangentAt(u);
  const gait = Math.sin(t * Math.PI * 12);
  const hop = moving ? 0.095 * Math.sin(t * Math.PI * 3) ** 4 : 0;
  position.y = groundHeight(position.x, position.z) + 0.018 + hop;
  return {
    position,
    yaw: Math.atan2(tangent.x, tangent.z),
    moving,
    gait,
    sniff: !moving && animate ? Math.sin((cycle * Math.PI) / 2) ** 2 : 0,
    speed: moving ? 6 * t * (1 - t) : 0,
  };
}
export function birdPose(time: number, animate = true) {
  const cycle = animate ? wrap(time, 26) : 0;
  const flying = cycle >= 4;
  const t = flying ? (cycle - 4) / 22 : 0;
  const u = smooth(t);
  const position = birdPath.getPointAt(u);
  const tangent = birdPath.getTangentAt(u);
  // Match the perched heading at both ends while velocity eases to zero.
  const heading = Math.atan2(tangent.x, tangent.z);
  const yaw =
    -Math.PI / 2 +
    Math.atan2(
      Math.sin(heading + Math.PI / 2),
      Math.cos(heading + Math.PI / 2),
    ) *
      Math.min(1, t * 12, (1 - t) * 12);
  const flight = flying ? Math.min(1, t * 16, (1 - t) * 16) : 0;
  const anchorWeight = flying ? Math.max(0, 1 - u * 12, 1 - (1 - u) * 12) : 1;
  return {
    position,
    tangent,
    yaw,
    flying,
    flight,
    anchorWeight,
    wing: flight * (0.28 + 0.65 * Math.sin(t * 132 * Math.PI)),
    pitch:
      flight * Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)) * -0.45,
  };
}
