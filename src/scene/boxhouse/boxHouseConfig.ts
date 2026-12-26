export const NODES = [0, 0.3, 0.6, 1] as const;
export type Node = (typeof NODES)[number];
export type ModuleId = "shell" | "furniture" | "details";
export type BoxHouseProgress = Record<ModuleId, number>;
export type TransitionState = "opened" | "closed" | "opening" | "closing";
export type Vec3 = [number, number, number];
export const MODULES: { id: ModuleId; name: string; stages: string[] }[] = [
  {
    id: "shell",
    name: "Case",
    stages: [
      "Base and outline",
      "Base and lid frame",
      "Case assembled with working lid",
      "Corner trim, latches, and window frames",
    ],
  },
  {
    id: "furniture",
    name: "Furniture",
    stages: [
      "Furnishings pending",
      "Bed, desk, and cabinet frames",
      "Mattress, desktop, and shelves",
      "Upholstery and trim",
    ],
  },
  {
    id: "details",
    name: "Details",
    stages: [
      "Decor pending",
      "Rug and artwork backing",
      "Layered rugs, figurine, and first stickers",
      "Stickers, animation, and finishing details",
    ],
  },
];
export const PALETTE = {
  shell: "#f3e3ce",
  lining: "#d6dfd0",
  mint: "#92cabc",
  teal: "#4f9384",
  pink: "#e6a7bb",
  wood: "#ad805c",
  lightWood: "#d9b586",
  cream: "#fff9eb",
  brass: "#ac8751",
  dark: "#395e58",
  leaf: "#719b70",
  paper: "#fffdf6",
};
export type Palette = typeof PALETTE;
export const SIZE = {
  width: 5.2,
  depth: 3.6,
  height: 1.15,
  hingeY: 1.18,
  hingeZ: -1.8,
  lidThickness: 0.32,
};
export function nodeFor(value: unknown): Node {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return value >= 1 ? 1 : value >= 0.6 ? 0.6 : value >= 0.3 ? 0.3 : 0;
}
export function allModules(value: Node): BoxHouseProgress {
  return { shell: value, furniture: value, details: value };
}
export function resolveProgress(raw: BoxHouseProgress) {
  const shell = nodeFor(raw.shell),
    furniture = nodeFor(raw.furniture),
    details = nodeFor(raw.details);
  const base = shell >= 0.3;
  const lid = shell >= 0.6;
  const waiting: string[] = [];
  if (!base && (furniture > 0 || details > 0))
    waiting.push("Interior furnishings appear at 30% Case progress.");
  if (!lid && (furniture >= 0.6 || details > 0))
    waiting.push("Lid shelving and decor appear at 60% Case progress.");
  if (base && details >= 0.6 && furniture < 0.6)
    waiting.push(
      "Books, cups, and the seated figurine appear at 60% Furniture progress.",
    );
  return {
    shell,
    furniture,
    details,
    base,
    lid,
    canToggle: lid,
    waiting,
    complete: shell === 1 && furniture === 1 && details === 1,
  };
}
export function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}
export function rigPose(value: number) {
  return {
    angle: (smooth((value - 0.06) / 0.66) * Math.PI * 100) / 180,
    ladderRoot: -Math.PI + (1 + Math.PI) * smooth((value - 0.81) / 0.13),
    ladderFold: -Math.PI * (1 - smooth((value - 0.94) / 0.06)),
    ladderY: 0.84 + 0.42 * smooth((value - 0.72) / 0.05),
    ladderZ: SIZE.depth / 2 - 0.2 + 0.25 * smooth((value - 0.77) / 0.04),
    latch: smooth(value / 0.06),
  };
}
export interface Volume {
  name: string;
  center: Vec3;
  size: Vec3;
}
// Also used by the model: furniture stays below the lid's swept volume.
export const BASE_VOLUMES: Volume[] = [
  { name: "bed", center: [-1.7, 0.52, -0.55], size: [1.42, 0.68, 2.08] },
  { name: "desk", center: [0.1, 0.46, -0.55], size: [1.42, 0.56, 0.78] },
  { name: "stool", center: [0.1, 0.4, 0.32], size: [0.57, 0.46, 0.57] },
  { name: "cabinet", center: [1.85, 0.51, -1.05], size: [1.16, 0.66, 1.02] },
  { name: "plant", center: [2.12, 0.52, 0.75], size: [0.52, 0.68, 0.52] },
];
export const GIRL_VOLUME: Volume = {
  name: "girl",
  center: [0.1, 0.745, 0.25],
  size: [0.44, 0.75, 0.5],
};
BASE_VOLUMES.push(GIRL_VOLUME);
export const LID_VOLUMES: Volume[] = [
  { name: "leftShelf", center: [-1.92, 0.04, 0.64], size: [1.02, 0.34, 0.08] },
  { name: "rightShelf", center: [1.9, 0.04, 2.27], size: [1.12, 0.34, 0.08] },
  { name: "books", center: [1.88, 0.06, 2.51], size: [0.8, 0.18, 0.4] },
];
