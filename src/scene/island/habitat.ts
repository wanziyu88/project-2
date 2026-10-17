export const WATER_LEVEL = -0.034;
export const HALF_X = 3.17;
export const HALF_Z = 2.445;
export const FLOOR = -0.98;
export const BOTTOM = -1.43;
export const SCENE_Y = -0.3;
export function smoothstep(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function sandRidge(x: number, z: number) {
  const phase =
    (x * 0.48 + z * 0.88) * 23 +
    0.8 * Math.sin(x * 2.1) +
    0.35 * Math.sin(z * 3.2);
  return 0.034 * Math.sin(phase) + 0.009 * Math.sin(phase * 2 + 0.4);
}
// Shared by the mesh, GPU height texture, placement and collision checks.
export function terrainHeight(x: number, z: number) {
  const a = Math.atan2(z / 1.48, x / 2.1);
  const radius =
    Math.hypot(x / 2.1, z / 1.48) /
    (1 + 0.035 * Math.sin(a * 5) + 0.035 * Math.cos(a * 3));
  const slope = 0.25 - 1.23 * smoothstep(0.57, 1.3, radius);
  const foundation =
    1 -
    smoothstep(
      0.93,
      1.32,
      Math.pow(
        Math.pow(Math.abs(x + 0.3) / 1.02, 6) +
          Math.pow(Math.abs(z + 0.35) / 0.83, 6),
        1 / 6,
      ),
    );
  const relief =
    0.065 * Math.sin(x * 3.1 + z * 1.7) * Math.cos(z * 2.4) + sandRidge(x, z);
  return (
    slope * (1 - foundation) + 0.25 * foundation + relief * (1 - foundation)
  );
}
export function waterMask(x: number, z: number) {
  return (
    smoothstep(0, 0.22, HALF_X - Math.abs(x)) *
    smoothstep(0, 0.22, HALF_Z - Math.abs(z)) *
    smoothstep(0.02, 0.2, WATER_LEVEL - terrainHeight(x, z))
  );
}
export function waterHeight(x: number, z: number) {
  return (
    WATER_LEVEL +
    (0.023 * Math.sin(x * 7.4 + z * 2.1) +
      0.014 * Math.cos(z * 8.2 - x * 2.8)) *
      waterMask(x, z)
  );
}
export type AnimalKind =
  "fish" | "turtle" | "octopus" | "seahorse" | "crab" | "jellyfish";
export const ANIMALS = [
  {
    kind: "fish",
    lane: 0,
    radius: 0.25,
    below: 0.13,
    above: 0.15,
    period: (2 * Math.PI) / 0.38,
  },
  {
    kind: "fish",
    lane: 1,
    radius: 0.25,
    below: 0.13,
    above: 0.15,
    period: (2 * Math.PI) / 0.32,
  },
  {
    kind: "fish",
    lane: 2,
    radius: 0.25,
    below: 0.17,
    above: 0.17,
    period: (2 * Math.PI) / 0.29,
  },
  {
    kind: "turtle",
    lane: 0,
    radius: 0.41,
    below: 0.07,
    above: 0.15,
    period: (2 * Math.PI) / 0.22,
  },
  {
    kind: "octopus",
    lane: 0,
    radius: 0.29,
    below: 0.14,
    above: 0.22,
    period: (2 * Math.PI) / 0.35,
  },
  {
    kind: "seahorse",
    lane: 0,
    radius: 0.16,
    below: 0.23,
    above: 0.22,
    period: (2 * Math.PI) / 0.25,
  },
  {
    kind: "crab",
    lane: 0,
    radius: 0.3,
    below: 0.13,
    above: 0.12,
    period: (2 * Math.PI) / 0.28,
  },
  {
    kind: "jellyfish",
    lane: 0,
    radius: 0.22,
    below: 0.44,
    above: 0.16,
    period: (2 * Math.PI) / 0.25,
  },
] as const;
export function swimPosition(
  kind: AnimalKind,
  time: number,
  offset = 0,
): [number, number, number] {
  if (kind === "octopus")
    return [
      0.92 + Math.cos(time * 0.35) * 0.07,
      -0.66 + Math.sin(time * 0.7) * 0.014,
      1.98 + Math.sin(time * 0.35) * 0.05,
    ];
  if (kind === "turtle")
    return [
      2.64 + Math.cos(time * 0.22) * 0.055,
      -0.275 + Math.sin(time * 0.44) * 0.012,
      -0.55 + Math.sin(time * 0.22) * 0.45,
    ];
  if (kind === "seahorse")
    return [
      2.57 + Math.sin(time * 0.25) * 0.045,
      -0.45 + Math.sin(time * 0.5) * 0.018,
      1.0 + Math.cos(time * 0.25) * 0.05,
    ];
  if (kind === "jellyfish")
    return [
      2.68 + Math.sin(time * 0.25) * 0.065,
      -0.29 + Math.sin(time * 0.5) * 0.018,
      1.91 + Math.cos(time * 0.25) * 0.035,
    ];
  if (kind === "crab") {
    const x = -1.82 + Math.sin(time * 0.28) * 0.14,
      z = 1.91 + Math.cos(time * 0.28) * 0.025;
    return [x, terrainHeight(x, z) + 0.13, z];
  }
  const lane = Math.max(0, Math.min(2, Math.round(offset)));
  const t = time * [0.38, 0.32, 0.29][lane] + lane * 2.1;
  const [cx, cz, rx, rz, y] = [
    [-2.68, 0.1, 0.1, 0.62, -0.265],
    [-2.65, 1.55, 0.09, 0.08, -0.465],
    [-0.35, 2.11, 0.46, 0.02, -0.665],
  ][lane];
  return [
    cx + Math.cos(t) * rx,
    y + Math.sin(t * 2) * 0.003,
    cz + Math.sin(t) * rz,
  ];
}
export function cloudPosition(
  index: number,
  time: number,
): [number, number, number] {
  const t = (time * Math.PI * 2) / (index ? 32 : 28);
  return [
    (index ? -1.9 : 1.35) + Math.sin(t) * 0.38,
    (index ? 3.85 : 3.9) + Math.sin(t * 2) * 0.045,
    (index ? -1.5 : -1.2) + Math.cos(t) * 0.13,
  ];
}
export const RIPPLE_LIFETIME = 1.8;
export function rippleEnvelope(age: number) {
  return age < 0 || age >= RIPPLE_LIFETIME
    ? 0
    : (1 - age / RIPPLE_LIFETIME) ** 2;
}
