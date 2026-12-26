import { createForestFixtures } from "../scene/forest/forestFixtures";
import {
  COMPATIBLE,
  TREE_NAMES,
  TERRAIN_NAMES,
  type ForestMemory,
} from "../scene/forest/forestState";
export const FOREST_PREVIEW_KEY = "gridtogether-personal-forest-preview-v1";
export const FOREST_BACKUP_KEY = "gridtogether-personal-forest-before-1029";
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
      (r.impact !== undefined && ![1, 2, 3, 4, 5].includes(r.impact)) ||
      (r.visualVersion !== undefined && r.visualVersion !== 2)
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
export function loadPreview(
  storage: Pick<Storage, "getItem"> & Partial<Pick<Storage, "setItem">>,
): {
  state: PreviewState;
  warning: string | null;
  writable: boolean;
} {
  try {
    const raw = storage.getItem(FOREST_PREVIEW_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (
        ![1, 2].includes(v.version) ||
        !validRecords(v.records) ||
        !["sample", "empty"].includes(v.mode)
      )
        throw Error("invalid");
      const needsMigration =
        v.version === 1 ||
        v.records.some(
          (r: ForestMemory) => r.impact === undefined || r.visualVersion !== 2,
        );
      if (needsMigration) {
        try {
          if (!storage.setItem)
            return {
              state: { records: v.records, mode: v.mode },
              warning: "Preview data needs a backup before it can be upgraded. Showing a read-only preview.",
              writable: false,
            };
          if (!storage.getItem(FOREST_BACKUP_KEY))
            storage.setItem(FOREST_BACKUP_KEY, raw);
          const records = v.records.map((r: ForestMemory) => ({
            ...r,
            impact: r.impact ?? 3,
            visualVersion: 2,
          }));
          storage.setItem(
            FOREST_PREVIEW_KEY,
            JSON.stringify({ version: 2, records, mode: v.mode }),
          );
          return {
            state: { records, mode: v.mode },
            warning: null,
            writable: true,
          };
        } catch {
          return {
            state: { records: v.records, mode: v.mode },
            warning:
              "Couldn't back up or upgrade the preview. Showing saved data in read-only mode.",
            writable: false,
          };
        }
      }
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
      warning: "Couldn't read the saved preview. Showing temporary demo data.",
      writable: false,
    };
  }
}
export function savePreview(
  storage: Pick<Storage, "setItem">,
  state: PreviewState,
) {
  storage.setItem(FOREST_PREVIEW_KEY, JSON.stringify({ version: 2, ...state }));
}
