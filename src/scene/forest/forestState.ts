import {
  impactStyle,
  OVERVIEW_YAW,
  OVERVIEW_ELEVATION,
  type Impact,
} from "./forestPresentation";
/** Standalone forest data contract. No dependency on the main workspace or storage. */
export const GENERATOR_VERSION = 1;
export const TREE_NAMES = {
  ancient: "Ancient Tree",
  broadleaf: "Broadleaf",
  pine: "Pine",
  fir: "Fir",
  birch: "Birch",
  fern: "Tree Fern",
  sapling: "Sapling",
  snag: "Deadwood",
} as const;
export const TERRAIN_NAMES = {
  moss: "Mossy Flat",
  terrace: "Terraced Soil",
  rock: "Rocky Rise",
  wetland: "Shallow Wetland",
  meadow: "Forest Clearing",
  humus: "Woodland Floor",
} as const;
export type TreeKind = keyof typeof TREE_NAMES;
export type TerrainKind = keyof typeof TERRAIN_NAMES;
export type DateSource = "completed" | "deliverable" | "unknown";
export type TaskMemoryInput = {
  taskId: string;
  projectId: string;
  projectName: string;
  taskTitle: string;
  ownerAtCompletion: string;
  completedAt: string | null;
  dateSource: DateSource;
  source: "demo" | "task";
  outcome: string;
};
export type ForestMemory = TaskMemoryInput & {
  mapVersion?: 1;
  mapEdges?: boolean[];
  impact?: Impact;
  visualVersion?: 2;
  id: string;
  generatorVersion: 1;
  seed: number;
  plot: {
    x: number;
    z: number;
    w: number;
    d: number;
    height: number;
    rotation: number;
  };
  recipe: { tree: TreeKind; terrain: TerrainKind; variant: number };
};
export type ForestBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};
export const CHUNK_SIZE = 8;
export function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++)
    h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export const COMPATIBLE: Record<TerrainKind, TreeKind[]> = {
  moss: ["ancient", "broadleaf", "sapling", "fern"],
  terrace: ["broadleaf", "pine", "birch"],
  rock: ["pine", "fir"],
  wetland: ["fern", "broadleaf"],
  meadow: ["birch", "ancient", "sapling"],
  humus: ["snag", "fir", "broadleaf"],
};
const key = (x: number, z: number) => `${x}:${z}`;
export function occupiedCells(records: ForestMemory[]) {
  const occupied = new Set<string>();
  for (const { plot: p } of records)
    for (let x = p.x; x < p.x + p.w; x++)
      for (let z = p.z; z < p.z + p.d; z++) occupied.add(key(x, z));
  return occupied;
}
function* spiral(): Generator<[number, number]> {
  yield [0, 0];
  for (let r = 1; ; r++) {
    for (let x = -r; x <= r; x++) yield [x, -r];
    for (let z = -r + 1; z <= r; z++) yield [r, z];
    for (let x = r - 1; x >= -r; x--) yield [x, r];
    for (let z = r - 1; z > -r; z--) yield [-r, z];
  }
}
export function appendMemory(
  records: ForestMemory[],
  task: TaskMemoryInput,
  preferred?: ForestMemory["recipe"],
): ForestMemory[] {
  // Task identity survives transfer and re-completion; ownership is a historical snapshot.
  if (records.some((r) => r.taskId === task.taskId)) return records;
  const seed = hash(
      `${task.ownerAtCompletion}/${task.taskId}/${GENERATOR_VERSION}`,
    ),
    rng = random(seed);
  const terrain =
    preferred?.terrain ??
    (Object.keys(TERRAIN_NAMES) as TerrainKind[])[Math.floor(rng() * 6)];
  const trees = COMPATIBLE[terrain];
  let tree = preferred?.tree ?? trees[Math.floor(rng() * trees.length)];
  const variant = preferred?.variant ?? Math.floor(rng() * 2);
  const size = rng();
  const w = tree === "ancient" || terrain === "wetland" || size > 0.67 ? 2 : 1;
  const d = w === 2 || size > 0.42 ? 2 : 1;
  const occupied = occupiedCells(records);
  let location: [number, number] = [0, 0];
  let bestScore = Infinity,
    candidates = 0;
  const minX = Math.min(0, ...records.map((r) => r.plot.x));
  const maxX = Math.max(0, ...records.map((r) => r.plot.x + r.plot.w));
  const minZ = Math.min(0, ...records.map((r) => r.plot.z));
  const maxZ = Math.max(0, ...records.map((r) => r.plot.z + r.plot.d));
  for (const [x, z] of spiral()) {
    let free = true;
    for (let dx = 0; dx < w; dx++)
      for (let dz = 0; dz < d; dz++)
        if (occupied.has(key(x + dx, z + dz))) free = false;
    if (free) {
      // Score only a bounded set of empty slots; existing memories never move.
      const spanX = Math.max(maxX, x + w) - Math.min(minX, x);
      const spanZ = Math.max(maxZ, z + d) - Math.min(minZ, z);
      const ratio = Math.max(spanX, spanZ) / Math.min(spanX, spanZ);
      const score =
        Math.hypot(x + w / 2, z + d / 2) + Math.abs(ratio - 1.618) * 0.8;
      if (score < bestScore) {
        bestScore = score;
        location = [x, z];
      }
      if (++candidates === 12 || records.length === 0) break;
    }
  }
  const [x, z] = location;
  if (!preferred) {
    const sameNeighbor = records.some(
      (r) =>
        Math.abs(r.plot.x - x) + Math.abs(r.plot.z - z) < 3 &&
        r.recipe.terrain === terrain &&
        r.recipe.tree === tree,
    );
    if (sameNeighbor) tree = trees[(trees.indexOf(tree) + 1) % trees.length];
  }
  const heights =
    terrain === "rock"
      ? [0.28, 0.5]
      : terrain === "terrace"
        ? [0.28, 0.5]
        : [0.12, 0.28];
  return [
    ...records,
    {
      ...task,
      impact: 3,
      visualVersion: 2,
      id: `forest-${task.taskId}`,
      seed,
      generatorVersion: GENERATOR_VERSION,
      plot: {
        x,
        z,
        w,
        d,
        height: heights[Math.floor(rng() * 2)],
        rotation: Math.floor(rng() * 4),
      },
      recipe: { tree, terrain, variant },
    },
  ];
}
export function plotCenter(r: ForestMemory): [number, number] {
  return [r.plot.x + r.plot.w / 2, r.plot.z + r.plot.d / 2];
}
/** Each record is indexed in all overlapping chunks, then deduplicated on query. */
export function indexMemories(records: ForestMemory[]) {
  const chunks = new Map<string, ForestMemory[]>();
  for (const r of records) {
    const p = r.plot;
    for (
      let x = Math.floor(p.x / 8);
      x <= Math.floor((p.x + p.w - 0.001) / 8);
      x++
    )
      for (
        let z = Math.floor(p.z / 8);
        z <= Math.floor((p.z + p.d - 0.001) / 8);
        z++
      ) {
        const k = key(x, z);
        const bucket = chunks.get(k) ?? [];
        bucket.push(r);
        chunks.set(k, bucket);
      }
  }
  return chunks;
}
export function queryMemories(
  index: ReturnType<typeof indexMemories>,
  bounds: ForestBounds,
) {
  const found = new Map<string, ForestMemory>();
  for (
    let x = Math.floor(bounds.minX / 8) - 1;
    x <= Math.floor(bounds.maxX / 8) + 1;
    x++
  )
    for (
      let z = Math.floor(bounds.minZ / 8) - 1;
      z <= Math.floor(bounds.maxZ / 8) + 1;
      z++
    )
      for (const r of index.get(key(x, z)) ?? []) {
        const p = r.plot;
        if (
          p.x + p.w >= bounds.minX - 2 &&
          p.x <= bounds.maxX + 2 &&
          p.z + p.d >= bounds.minZ - 2 &&
          p.z <= bounds.maxZ + 2
        )
          found.set(r.id, r);
      }
  return [...found.values()];
}
export function memoryDate(r: TaskMemoryInput) {
  if (!r.completedAt || r.dateSource === "unknown") return "Completion date unavailable";
  const parsed = new Date(r.completedAt);
  if (!Number.isFinite(parsed.getTime())) return "Completion date unavailable";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Shanghai",
  }).format(parsed);
}
/** Orthographic screen-space bounds, including canopy height and a small shadow margin. */
export function intersectsForestView(
  r: ForestMemory,
  center: [number, number],
  width: number,
  aspect: number,
  yaw = OVERVIEW_YAW,
  elevation = OVERVIEW_ELEVATION,
  targetY = 0.45,
) {
  const [x, z] = plotCenter(r),
    dx = x - center[0],
    dz = z - center[1];
  const sx = dx * Math.cos(yaw) - dz * Math.sin(yaw),
    sy =
      -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) * Math.sin(elevation) -
      targetY * Math.cos(elevation);
  const rx =
      (r.plot.w * Math.abs(Math.cos(yaw)) +
        r.plot.d * Math.abs(Math.sin(yaw))) /
        2 +
      0.4,
    ry =
      ((r.plot.w * Math.abs(Math.sin(yaw)) +
        r.plot.d * Math.abs(Math.cos(yaw))) *
        Math.sin(elevation)) /
      2;
  const top =
    (impactStyle(r).height +
      (r.recipe.tree === "ancient" ? 2.2 : 1.8) * impactStyle(r).tree) *
    Math.cos(elevation);
  return (
    sx + rx >= -width / 2 - 0.6 &&
    sx - rx <= width / 2 + 0.6 &&
    sy + ry + top >= -width / aspect / 2 - 0.6 &&
    sy - ry <= width / aspect / 2 + 0.6
  );
}
