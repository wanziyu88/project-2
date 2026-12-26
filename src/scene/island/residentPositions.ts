import type { Project } from "@/types";
import { MODULES } from "./islandConfig";
import { terrainHeight, SCENE_Y } from "./habitat";
const sites = [
  [-1.5, 0.35],
  [-0.75, 1.0],
  [0.85, 0.72],
  [0.8, -0.95],
  [1.15, 0.15],
] as const;
export function islandResidentPosition(
  project: Project,
  memberId: string,
  fallback: number,
  working = false,
): [number, number, number] {
  const index = MODULES.findIndex(
    (m) => project.islandConstruction?.owners[m.id] === memberId,
  );
  const [x, z] = sites[index >= 0 ? index : fallback % sites.length];
  if (working && index >= 0) {
    const [mx, height, mz] = [
      [1.45, .58, .84],
      [-.76, .57, 1.15],
      [-1.05, 1.18, -.13],
      [1.04, 1.7, -.87],
      [1.38, .8, .37],
    ][index];
    return [mx, height + SCENE_Y, mz];
  }
  return [x, terrainHeight(x, z) + SCENE_Y + 0.2, z];
}
