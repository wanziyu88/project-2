export const WATER_LEVEL = -0.034;
export const HALF_X = 3.17;
export const HALF_Z = 2.445;
export const FLOOR = -0.98;
export const BOTTOM = -1.43;
export const SAND_ROUND_HEIGHT = 0.24;
export const CLOUD_PERIODS = [40, 48] as const;
export const SHORE_MOTION_START = -0.12;
export const SHORE_MOTION_END = 0.06;
export const WATER_CONTACT_GAP = 0.002;
export const SCENE_Y = -0.3;
export const MAX_RIPPLE_DISPLACEMENT = 0.065;
export const WATER_EDGE_GAIN = 0.75;
export const WATER_SEGMENTS = 224;
export const WATER_OPTICS = {
  color: "#a3dedc",
  attenuationColor: "#8dd5d3",
  transmission: 0.84,
  thickness: 0.85,
  attenuationDistance: 3,
  ior: 1.33,
  roughness: 0.18,
} as const;
export const DOCK_POSITION: [number, number, number] = [1.8, 0, 0.98];
export const SEABED_DECORATIONS = [
  [-2.5, 0.55],
  [-1.95, -1.33],
  [2.35, -0.9],
  [1.55, -1.6],
] as const;
export function smoothstep(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export function ellipseRadius(x: number, z: number, scale = 1) {
  return Math.hypot(x / (HALF_X * scale), z / (HALF_Z * scale));
}
export function ellipseDistance(x: number, z: number, scale = 1) {
  return (1 - ellipseRadius(x, z, scale)) * HALF_Z * scale;
}
export function bowlScale(height: number) {
  return (
    1 - 0.1 * smoothstep(0, 1, (WATER_LEVEL - height) / (WATER_LEVEL - BOTTOM))
  );
}
export function bowlPoint(
  angle: number,
  height: number,
): [number, number, number] {
  const scale = bowlScale(height);
  return [
    HALF_X * scale * Math.cos(angle),
    height,
    HALF_Z * scale * Math.sin(angle),
  ];
}

// A tangent-matched cubic turns the lower sand wall into the flat underside.
export function sandProfile(height: number): [number, number] {
  const top = BOTTOM + SAND_ROUND_HEIGHT;
  if (height >= top) return [bowlScale(height), height];
  const t = Math.max(0, Math.min(1, (top - height) / SAND_ROUND_HEIGHT));
  const s = 1 - t;
  const scale = bowlScale(top);
  const slope = (bowlScale(top + 0.0001) - bowlScale(top - 0.0001)) / 0.0002;
  const end = bowlScale(BOTTOM) - 0.06;
  return [
    s ** 3 * scale +
      3 * s * s * t * (scale - slope * 0.12) +
      3 * s * t * t * (end + 0.035) +
      t ** 3 * end,
    s ** 3 * top +
      3 * s * s * t * (top - 0.12) +
      (3 * s * t * t + t ** 3) * BOTTOM,
  ];
}
export function sandSidePoint(
  angle: number,
  height: number,
): [number, number, number] {
  const [scale, y] = sandProfile(height);
  return [
    HALF_X * scale * Math.cos(angle),
    y,
    HALF_Z * scale * Math.sin(angle),
  ];
}
export function seabedBoundary(angle: number): [number, number, number] {
  let point = bowlPoint(angle, FLOOR);
  for (let iteration = 0; iteration < 16; iteration++) {
    point = bowlPoint(angle, terrainHeight(point[0], point[2]));
  }
  return [point[0], terrainHeight(point[0], point[2]), point[2]];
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
    smoothstep(0.00001, 0.16, ellipseDistance(x, z)) *
    smoothstep(0.02, 0.2, WATER_LEVEL - terrainHeight(x, z))
  );
}
export function waterMotionMask(positionX: number, positionZ: number) {
  const radius = ellipseRadius(positionX, positionZ);
  if (radius > 1.000001) return 0;
  return (
    smoothstep(
      SHORE_MOTION_START,
      SHORE_MOTION_END,
      WATER_LEVEL - terrainHeight(positionX, positionZ),
    ) *
    (1 - (1 - WATER_EDGE_GAIN) * smoothstep(0.78, 0.95, radius))
  );
}
export function waterSideProfile(depth: number, height: number) {
  const fraction = (WATER_LEVEL - height) / depth;
  const blend = Math.max(0, Math.min(1, fraction / 0.3));
  return [
    1 - smoothstep(0, 1, blend),
    (6 * blend * (1 - blend)) / (0.3 * depth),
  ] as const;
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
      1.0 + Math.cos(time * 0.35) * 0.05,
      -0.44 + Math.sin(time * 0.7) * 0.014,
      1.75 + Math.sin(time * 0.35) * 0.04,
    ];
  if (kind === "turtle")
    return [
      2.6 + Math.cos(time * 0.22) * 0.025,
      -0.34 + Math.sin(time * 0.44) * 0.012,
      -0.1 + Math.sin(time * 0.22) * 0.12,
    ];
  if (kind === "seahorse")
    return [
      2.35 + Math.sin(time * 0.25) * 0.045,
      -0.45 + Math.sin(time * 0.5) * 0.018,
      0.75 + Math.cos(time * 0.25) * 0.05,
    ];
  if (kind === "jellyfish")
    return [
      0.5 + Math.sin(time * 0.25) * 0.065,
      -0.36 + Math.sin(time * 0.5) * 0.018,
      -1.95 + Math.cos(time * 0.25) * 0.035,
    ];
  if (kind === "crab") {
    const x = -1.35 + Math.sin(time * 0.28) * 0.08,
      z = 1.6 + Math.cos(time * 0.28) * 0.025;
    return [x, terrainHeight(x, z) + 0.13, z];
  }
  const lane = Math.max(0, Math.min(2, Math.round(offset)));
  const t = time * [0.38, 0.32, 0.29][lane] + lane * 2.1;
  const [cx, cz, rx, rz, y] = [
    [-2.55, -0.1, 0.06, 0.38, -0.37],
    [-2.1, 1.05, 0.06, 0.06, -0.42],
    [-0.25, 1.98, 0.3, 0.02, -0.53],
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
  const t = (time * Math.PI * 2) / CLOUD_PERIODS[index ? 1 : 0] + index * 1.7;
  return [
    (index ? -1.05 : 1.0) + Math.sin(t) * 0.28,
    (index ? 4.2 : 4.35) + Math.sin(t * 2) * 0.025,
    (index ? -0.45 : -0.25) + Math.cos(t) * 0.12,
  ];
}
export const RIPPLE_LIFETIME = 2.8;
export function rippleEnvelope(age: number) {
  return age < 0 || age >= RIPPLE_LIFETIME
    ? 0
    : (1 - smoothstep(0, RIPPLE_LIFETIME, age)) ** 1.5;
}
