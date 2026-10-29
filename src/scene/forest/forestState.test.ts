import { describe, it, expect } from "vitest";
import {
  appendMemory,
  indexMemories,
  queryMemories,
  intersectsForestView,
  memoryDate,
  occupiedCells,
  TREE_NAMES,
  TERRAIN_NAMES,
} from "./forestState";
import { createForestFixtures, demoTask } from "./forestFixtures";
import { buildPlotParts } from "./forestAssets";
import {
  loadPreview,
  savePreview,
  validRecords,
  FOREST_PREVIEW_KEY,
} from "../../personal-forest-preview/previewStorage";

describe("independent task forest", () => {
  it("starts with 12 stable task memories covering the model library and fixed dates", () => {
    const a = createForestFixtures(),
      b = createForestFixtures();
    expect(a).toEqual(b);
    expect(a).toHaveLength(12);
    expect(new Set(a.map((r) => r.recipe.tree)).size).toBe(
      Object.keys(TREE_NAMES).length,
    );
    expect(new Set(a.map((r) => r.recipe.terrain)).size).toBe(
      Object.keys(TERRAIN_NAMES).length,
    );
    expect(new Set(a.map((r) => r.projectId)).size).toBe(3);
    expect(validRecords(a)).toBe(true);
  });
  it("appends without changing older coordinates or recipes and cannot duplicate a transferred task", () => {
    const before = createForestFixtures(),
      snapshot = JSON.stringify(before),
      next = appendMemory(before, demoTask(12));
    expect(JSON.stringify(before)).toBe(snapshot);
    expect(next.slice(0, 12)).toEqual(before);
    expect(
      appendMemory(next, { ...demoTask(12), ownerAtCompletion: "另一个成员" }),
    ).toBe(next);
    expect(appendMemory(before, demoTask(12))).toEqual(next);
  });
  it("generates 500 non-overlapping plots and queries only the visible area", () => {
    const all = createForestFixtures(500),
      expectedArea = all.reduce((sum, r) => sum + r.plot.w * r.plot.d, 0);
    expect(occupiedCells(all).size).toBe(expectedArea);
    expect(validRecords(all)).toBe(true);
    const index = indexMemories(all),
      box = { minX: -5, maxX: 5, minZ: -5, maxZ: 5 };
    const visible = queryMemories(index, box);
    expect(visible.length).toBeLessThan(150);
    expect(new Set(visible.map((r) => r.id)).size).toBe(visible.length);
    expect(
      queryMemories(index, {
        minX: 10000,
        maxX: 10010,
        minZ: 10000,
        maxZ: 10010,
      }),
    ).toEqual([]);
    expect(queryMemories(index, box)).toEqual(visible);
    // A multi-cell record crossing a chunk edge must be found from either side only once.
    const crossing = {
      ...all[0],
      plot: { ...all[0].plot, x: 7, z: 7, w: 2, d: 2 },
    };
    expect(
      queryMemories(indexMemories([crossing]), {
        minX: 8,
        maxX: 9,
        minZ: 8,
        maxZ: 9,
      }),
    ).toEqual([crossing]);
  });
  it("rebuilds immutable model configurations and reduces detail at a distance", () => {
    for (const r of createForestFixtures()) {
      const before = JSON.stringify(r),
        full = buildPlotParts(r),
        far = buildPlotParts(r, false);
      expect(buildPlotParts(r)).toEqual(full);
      expect(far.length).toBeLessThan(full.length);
      expect(JSON.stringify(r)).toBe(before);
      for (const part of full) {
        expect([...part.p, ...part.s, ...part.q].every(Number.isFinite)).toBe(
          true,
        );
        expect(part.s.every((v) => v > 0)).toBe(true);
      }
    }
  });
  it("culls offscreen terrain while keeping canopies that extend into the viewport", () => {
    const all = createForestFixtures(500);
    const visible = all.filter((r) =>
      intersectsForestView(r, [0.5, 0.5], 13, 1280 / 720),
    );
    expect(visible.length).toBeLessThan(130);
    expect(visible.length).toBeGreaterThan(20);
    const shifted = all.map((r) => ({
      ...r,
      plot: { ...r.plot, x: r.plot.x + 100000, z: r.plot.z - 100000 },
    }));
    expect(
      shifted
        .filter((r) =>
          intersectsForestView(r, [100000.5, -99999.5], 13, 1280 / 720),
        )
        .map((r) => r.id),
    ).toEqual(visible.map((r) => r.id));
  });
  it("round trips only the preview key and never overwrites unreadable data", () => {
    const values = new Map<string, string>([
      ["gridtogether-demo-v1", "main-workspace-untouched"],
    ]);
    const storage = {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => {
        values.set(k, v);
      },
    };
    const initial = loadPreview(storage);
    savePreview(storage, initial.state);
    expect(loadPreview(storage).state).toEqual(initial.state);
    expect(values.get("gridtogether-demo-v1")).toBe("main-workspace-untouched");
    values.set(FOREST_PREVIEW_KEY, "broken-json");
    const result = loadPreview(storage);
    expect(result.writable).toBe(false);
    expect(result.warning).toBeTruthy();
    expect(values.get(FOREST_PREVIEW_KEY)).toBe("broken-json");
    expect(() =>
      savePreview(
        {
          setItem() {
            throw Error("quota");
          },
        },
        initial.state,
      ),
    ).toThrow("quota");
  });
  it("rejects corrupt or overlapping stored layouts and does not invent missing dates", () => {
    const records = createForestFixtures();
    expect(
      validRecords([{ ...records[0], plot: { ...records[0].plot, x: NaN } }]),
    ).toBe(false);
    expect(
      validRecords([
        records[0],
        { ...records[1], plot: { ...records[1].plot, x: 0, z: 0 } },
      ]),
    ).toBe(false);
    expect(
      memoryDate({ ...demoTask(0), completedAt: null, dateSource: "unknown" }),
    ).toBe("完成时间未记录");
    expect(memoryDate(demoTask(0))).toContain("2026");
  });
});
