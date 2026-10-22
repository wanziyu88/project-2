// Adapted from the user-supplied React Bits Sticker Peel: cylindrical fold and
// damped springs. Distances are in boxhouse units rather than CSS pixels.
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export interface Spring {
  value: number;
  velocity: number;
}
export const spring = (value = 0): Spring => ({ value, velocity: 0 });
export function stepSpring(
  s: Spring,
  target: number,
  frequency: number,
  damping: number,
  dt: number,
) {
  const omega = 2 * Math.PI * frequency;
  s.velocity +=
    (omega * omega * (target - s.value) - 2 * damping * omega * s.velocity) *
    dt;
  s.value += s.velocity * dt;
}
export function foldPoint(
  x: number,
  y: number,
  dx: number,
  dy: number,
  fold: number,
  radius: number,
) {
  const s = x * dx + y * dy,
    d = fold - s;
  if (d <= 0) return [x, y, 0, 0, 0, 1] as const;
  const theta = d / radius;
  let along = fold + d - Math.PI * radius,
    z = 2 * radius;
  let nx = 0,
    ny = 0,
    nz = -1;
  if (theta < Math.PI) {
    along = fold - radius * Math.sin(theta);
    z = radius * (1 - Math.cos(theta));
    nx = dx * Math.sin(theta);
    ny = dy * Math.sin(theta);
    nz = Math.cos(theta);
  }
  return [x + (along - s) * dx, y + (along - s) * dy, z, nx, ny, nz] as const;
}
