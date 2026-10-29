import { createForestFixtures } from "../scene/forest/forestFixtures";
import {
  COMPATIBLE,
  TREE_NAMES,
  TERRAIN_NAMES,
  type ForestMemory,
} from "../scene/forest/forestState";
export const FOREST_PREVIEW_KEY = "gridtogether-personal-forest-preview-v1";
export type PreviewState = {
  records: ForestMemory[];
  mode: "sample" | "empty";
};
export function validRecords(value: unknown): value is ForestMemory[] {
  if (!Array.isArray(value) || value.length > 2000) return false;
  const ids = new Set<string>(),
    cells = new Set<string>();
  return value.every((r) => {
    if (
      !r ||
      typeof r !== "object" ||
      typeof r.taskId !== "string" ||
      ids.has(r.taskId) ||
      r.id !== `forest-${r.taskId}` ||
      r.generatorVersion !== 1
    )
      return false;
    if (
      ![
        r.taskTitle,
        r.projectId,
        r.projectName,
        r.ownerAtCompletion,
        r.outcome,
      ].every((v) => typeof v === "string")
    )
      return false;
    if (
      !["demo", "task"].includes(r.source) ||
      !["completed", "deliverable", "unknown"].includes(r.dateSource)
    )
      return false;
    if (
      r.completedAt !== null &&
      (typeof r.completedAt !== "string" ||
        !Number.isFinite(Date.parse(r.completedAt)))
    )
      return false;
    if (
      !r.recipe ||
      !(r.recipe.tree in TREE_NAMES) ||
      !(r.recipe.terrain in TERRAIN_NAMES) ||
      ![0, 1].includes(r.recipe.variant)
    )
      return false;
    if (
      !COMPATIBLE[r.recipe.terrain as keyof typeof COMPATIBLE].includes(
        r.recipe.tree,
      )
    )
      return false;
    const p = r.plot;
    if (
      !p ||
      ![p.x, p.z].every((v) => Number.isInteger(v) && Math.abs(v) < 1e7) ||
      ![1, 2].includes(p.w) ||
      ![1, 2].includes(p.d) ||
      ![0, 1, 2, 3].includes(p.rotation) ||
      ![0.12, 0.28, 0.5].includes(p.height) ||
      !Number.isInteger(r.seed)
    )
      return false;
    for (let x = p.x; x < p.x + p.w; x++)
      for (let z = p.z; z < p.z + p.d; z++) {
        const k = `${x}:${z}`;
        if (cells.has(k)) return false;
        cells.add(k);
      }
    ids.add(r.taskId);
    return true;
  });
}
export function loadPreview(storage: Pick<Storage, "getItem">): {
  state: PreviewState;
  warning: string | null;
  writable: boolean;
} {
  try {
    const raw = storage.getItem(FOREST_PREVIEW_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (
        v.version !== 1 ||
        !validRecords(v.records) ||
        !["sample", "empty"].includes(v.mode)
      )
        throw Error("invalid");
      return {
        state: { records: v.records, mode: v.mode },
        warning: null,
        writable: true,
      };
    }
    return {
      state: { records: createForestFixtures(), mode: "sample" },
      warning: null,
      writable: true,
    };
  } catch {
    return {
      state: { records: createForestFixtures(), mode: "sample" },
      warning: "预览存档暂时无法读取，正在显示临时样例；原存档已保留。",
      writable: false,
    };
  }
}
export function savePreview(
  storage: Pick<Storage, "setItem">,
  state: PreviewState,
) {
  storage.setItem(FOREST_PREVIEW_KEY, JSON.stringify({ version: 1, ...state }));
}
