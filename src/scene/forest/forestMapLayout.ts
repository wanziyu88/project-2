import { type ForestMemory } from "./forestState";

/** Independent presentation layout. Historical task/plot records are never migrated in place. */
export type ForestMapLayout = { version: 3; slots: Record<string, [number, number]> };
const neighbors = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const key = (x: number, z: number) => `${x},${z}`;
export const MAP_UNIT = .5;
export const MAP_HEIGHT = .12;
export function mapSurfaceHeight(r: ForestMemory) {
  return MAP_HEIGHT + (r.seed % 4) * .055;
}
export function reconcileForestMap(records: ForestMemory[], saved?: ForestMapLayout): ForestMapLayout {
  const slots: ForestMapLayout["slots"] = {};
  const projects = [...new Set(records.map(r => r.projectId))];
  const occupied = new Set<string>();
  projects.forEach((project, index) => {
    const tasks = records.filter(r => r.projectId === project);
    const anchor: [number,number] = [index % 2 * 4 - 2, Math.floor(index/2)*4 - 2];
    tasks.forEach((r,i) => {
      const old = saved?.version === 3 ? saved.slots?.[r.id] : undefined;
      // Bent, branching silhouettes rather than rectangular task arrays.
      const shape = [[0,0],[1,0],[1,1],[2,1],[0,-1],[-1,-1],[-1,-2],[0,-2]];
      const p=shape[i%shape.length];
      let location: [number,number] = old && old.length===2 && old.every(Number.isSafeInteger) ? old : [anchor[0]+p[0]+Math.floor(i/8)*3,anchor[1]+p[1]];
      while(occupied.has(key(...location))) location=[location[0],location[1]-1];
      slots[r.id]=location; occupied.add(key(...location));
    });
  });
  return {version:3,slots};
}
// Compress empty bands only. Plot footprints and adjoining plots keep their original size.
function compactAxis(slots: number[], plotSize: number) {
  const positions = new Map<number, number>();
  let previous: number | undefined;
  let removed = 0;
  for (const slot of [...new Set(slots)].sort((a, b) => a - b)) {
    if (previous !== undefined) {
      const emptyCells = (slot - previous - 1) * plotSize / MAP_UNIT;
      removed += Math.floor(emptyCells / 2) * MAP_UNIT;
    }
    positions.set(slot, slot * plotSize - removed);
    previous = slot;
  }
  return positions;
}

export function presentForestMap(records: ForestMemory[], layout: ForestMapLayout): ForestMemory[] {
  const slots = Object.values(layout.slots);
  const all = new Set(slots.map(p => key(...p)));
  const xPositions = compactAxis(slots.map(([x]) => x), 1.5);
  const zPositions = compactAxis(slots.map(([, z]) => z), 2);
  return records.map(r => {
    const [x,z] = layout.slots[r.id];
    const mapEdges = neighbors.map(([dx,dz]) => !all.has(key(x+dx,z+dz)));
    return { ...r, mapEdges, mapVersion: 1, plot: {
      ...r.plot, x: xPositions.get(x)! - .75, z: zPositions.get(z)! - 1, w: 1.5, d: 2,
    } };
  });
}
