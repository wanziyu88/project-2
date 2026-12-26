import type { Project } from "@/types";
import { CABIN_MODULES } from "./cabinState";
import { groundHeight, stairSteps } from "./cabinLayout";
export const CABIN_WORLD_SCALE = 0.78;
export const CABIN_WORLD_Y = -0.64;
// Ground sites stay clear of the squirrel loop, stairway and tree roots.
const sites = [
  [-2.85, 0.72],
  [1.55, 2.4],
  [2.9, 0.45],
  [-1.9, 2.28],
] as const;
export function cabinResidentPosition(
  project: Project,
  memberId: string,
  fallback: number,
  working = false,
): [number, number, number] {
  const index = CABIN_MODULES.findIndex(
    (id) => project.cabinConstruction?.owners[id] === memberId,
  );
  const [x, z] = sites[index < 0 ? fallback % 4 : index];
  if (working && index >= 0) {
    const tread = stairSteps[3];
    const [mx, my, mz] = [
      [-2.14, 2.18, .58],
      [tread.x + tread.across.x * .61, tread.top + .64, tread.z + tread.across.z * .61],
      [1.26, 3.25, .82],
      [-1.16, 1.02, 1.34],
    ][index];
    return [mx * CABIN_WORLD_SCALE, my * CABIN_WORLD_SCALE + CABIN_WORLD_Y, mz * CABIN_WORLD_SCALE];
  }
  return [
    x * CABIN_WORLD_SCALE,
    groundHeight(x, z) * CABIN_WORLD_SCALE + CABIN_WORLD_Y + 0.2,
    z * CABIN_WORLD_SCALE,
  ];
}
