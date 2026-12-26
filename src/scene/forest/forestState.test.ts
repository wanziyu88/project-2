import { introSchedule } from "./forestIntro";
import { proximityScale } from "./ForestProximity";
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
import { buildPlotParts, plotModelBounds } from "./forestAssets";
import {
  IMPACTS,
  copyPose,
  overviewPose,
  interpolatePose,
  growthScale,
  forestWind,
} from "./forestPresentation";
import {
  loadPreview,
  savePreview,
  validRecords,
  FOREST_PREVIEW_KEY,
} from "../../personal-forest-preview/previewStorage";

describe("independent task forest", () => {
  it("groups whole trees and schedules stable local randomness from left to right", () => {
    const r = createForestFixtures()[0],
      parts = buildPlotParts(r);
    const tree = parts.filter((p) => p.intro?.unit.includes("/tree-"));
    expect(tree.length).toBeGreaterThan(3);
    expect(
      new Set(
        tree
          .filter((p) => p.plantRoot?.[0] === 0 && p.plantRoot?.[2] === 0)
          .map((p) => p.intro?.unit),
      ).size,
    ).toBe(1);
    expect(new Set(parts.map((p) => p.intro?.unit)).size).toBeGreaterThan(5);
    const units = [
      { id: "a/ground", task: "a", x: 0, ground: true },
      { id: "a/tree", task: "a", x: 0, ground: false },
      { id: "b/ground", task: "b", x: 10, ground: true },
    ];
    const s = introSchedule(units);
    expect(introSchedule(units)).toEqual(s);
    expect(s.get("a/tree")!).toBeGreaterThanOrEqual(s.get("a/ground")! + 0.1);
    expect(s.get("b/ground")!).toBeGreaterThan(s.get("a/tree")!);
  });
  it("maps proximity continuously and clamps the influence radius", () => {
    expect(proximityScale(0)).toBeCloseTo(1.14);
    expect(proximityScale(100)).toBeCloseTo(1.07);
    expect(proximityScale(200)).toBe(1);
    expect(proximityScale(800)).toBe(1);
  });
  it("keeps inactive plants static and marks only living tree parts for root motion", () => {
    for (let t = 0; t < 10; t += 0.1) {
      expect(forestWind(t, 0)).toBeCloseTo(0);
      expect(Math.abs(forestWind(t, 1))).toBeLessThanOrEqual(0.018);
    }
    for (const r of createForestFixtures()) {
      const moving = buildPlotParts(r).filter((p) => p.plantRoot);
      if (r.recipe.tree !== "snag") expect(moving.length).toBeGreaterThan(0);
      expect(moving.every((p) => p.shape !== "water")).toBe(true);
    }
  });
  it("preserves old memories when migration backup fails and backs up before upgrading", () => {
    const records = createForestFixtures().map(
      ({ impact, visualVersion, ...r }) => r,
    );
    const raw = JSON.stringify({ version: 1, mode: "sample", records });
    const values = new Map([[FOREST_PREVIEW_KEY, raw]]);
    const failed = loadPreview({
      getItem: (k) => values.get(k) ?? null,
      setItem: () => {
        throw Error("quota");
      },
    });
    expect(failed.state.records).toEqual(records);
    expect(failed.writable).toBe(false);
    expect(values.get(FOREST_PREVIEW_KEY)).toBe(raw);
    const upgraded = loadPreview({
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => {
        values.set(k, v);
      },
    });
    expect([...values.values()]).toContain(raw);
    expect(upgraded.state.records.every((r) => r.impact === 3)).toBe(true);
    expect(upgraded.state.records.map((r) => r.plot)).toEqual(
      records.map((r) => r.plot),
    );
  });
  it("increases all model heights across five influence levels without changing recipes or coordinates", () => {
    for (const record of createForestFixtures()) {
      const before = JSON.stringify(record);
      let previous = 0;
      for (const impact of IMPACTS) {
        const box = plotModelBounds({ ...record, impact });
        expect(box.max.y).toBeGreaterThan(previous);
        previous = box.max.y;
        expect(box.max.x - box.min.x).toBeLessThanOrEqual(record.plot.w + 0.05);
        expect(box.max.z - box.min.z).toBeLessThanOrEqual(record.plot.d + 0.05);
      }
      expect(JSON.stringify(record)).toBe(before);
    }
  });
  it("restores an independent camera snapshot exactly and bounds opening growth", () => {
    const original = overviewPose([4, -7]);
    const saved = copyPose(original);
    original.center[0] = 100;
    const detail = { ...original, width: 8, yaw: 0.5, elevation: 0.4 };
    expect(interpolatePose(detail, saved, 1)).toEqual(overviewPose([4, -7]));
    expect(growthScale(0)).toBe(0.06);
    expect(growthScale(1)).toBe(1);
    expect(
      Math.max(...Array.from({ length: 101 }, (_, i) => growthScale(i / 100))),
    ).toBeLessThan(1.08);
  });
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
    expect(visible.length).toBeLessThan(150);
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
        {
          ...records[1],
          plot: {
            ...records[1].plot,
            x: records[0].plot.x,
            z: records[0].plot.z,
          },
        },
      ]),
    ).toBe(false);
    expect(
      memoryDate({ ...demoTask(0), completedAt: null, dateSource: "unknown" }),
    ).toBe("Completion date unavailable");
    expect(memoryDate(demoTask(0))).toContain("2026");
  });
});
