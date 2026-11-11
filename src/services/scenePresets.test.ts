import { memberIslandProgress } from "@/utils/islandProgress";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import { ensureScenePresets, hasAllScenePresets } from "./scenePresets";
import { projectMembers } from "@/utils/projectMembers";
import { migrateCabin } from "@/utils/cabinProgress";
import { validCompletion } from "@/utils/islandProgress";
import { syncPersonalForest } from "@/utils/personalForest";
const key = "gridtogether-demo-v1",
  backup = "gridtogether-before-scene-presets";
const map = new Map<string, string>();
beforeEach(() => {
  map.clear();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
});
describe("三个默认场景项目", () => {
  it("同步升级已保存的重复任务和森林记录，保留历史地块", async () => {
    const old = createSeed();
    old.schemaRevision = 7;
    ensureScenePresets(old);
    syncPersonalForest(old);
    const before = old.forestMemories!.lin.filter(
      (record) => record.taskTitle === "明确产品核心功能",
    );
    expect(before).toHaveLength(3);
    map.set(key, JSON.stringify(old));

    const { workspaceService } = await import("./workspaceService");
    const stored = JSON.parse(map.get(key)!);
    const data = workspaceService.getSnapshot();
    const titles = before.map((record) => {
      const task = data.tasks.find((item) => item.id === record.taskId)!;
      const memory = data.forestMemories!.lin.find((item) => item.id === record.id)!;
      expect(memory.taskTitle).toBe(task.title);
      expect(memory.plot).toEqual(record.plot);
      expect(memory.outcome).toContain(task.title);
      expect(task.title).not.toBe("明确产品核心功能");
      return task.title;
    });
    expect(new Set(titles).size).toBe(3);
    expect(stored.forestMemories).toEqual(data.forestMemories);
  });
  it("全新浏览器自动保存三套场景，成员分别为4/3/5且所有样例记录唯一有效", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const data = s.getSnapshot();
    expect(data.projects.filter(p=>!p.archived).map((p) => p.sceneTemplate)).toEqual([
      "treehouse",
      "dollhouse",
      "pond",
    ]);
    expect(
      data.projects.filter(p=>!p.archived).map((p) => projectMembers(p, data.members).length),
    ).toEqual([4, 3, 5]);
    expect(new Set(data.tasks.map((t) => t.id)).size).toBe(data.tasks.length);
    const results = data.tasks.flatMap((t) => t.deliverables.map((d) => d.id));
    expect(new Set(results).size).toBe(results.length);
    for (const p of data.projects.filter(p=>!p.archived)) {
      const allowed = new Set(projectMembers(p, data.members).map((m) => m.id));
      const tasks = data.tasks.filter((t) => t.projectId === p.id);
      expect(tasks.length).toBeGreaterThan(0);
      expect(tasks.every((t) => allowed.has(t.assigneeId))).toBe(true);
      expect(
        p.cabinConstruction || p.boxHouseConstruction || p.islandConstruction,
      ).toBeDefined();
    }
    for (const task of data.tasks.filter(validCompletion))
      expect(data.rewardedTaskIds).toContain(task.id);
    expect(JSON.parse(map.get(key)!)).toEqual(data);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(data);
  });
  it("单场景旧存档备份后只补缺失类型，保留原项目、任务成果与个人历史", async () => {
    const old = createSeed();
    old.schemaRevision = 6;
    old.projects[0].sceneTemplate = "treehouse";
    old.projects[0].name = "我的自定义项目";
    migrateCabin(old.projects[0], old.tasks, old.members);
    old.projects[0].cabinConstruction!.built.forest = 0.6;
    old.personalScenes = { lin: { stage: 6, completionSerial: 9 } };
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService: s } = await import("./workspaceService");
    const data = s.getSnapshot();
    expect(data.projects).toHaveLength(3);
    expect(data.projects[0].name).toEqual(old.projects[0].name);
    expect(data.projects[0].cabinConstruction!.built.forest).toBe(memberIslandProgress(data.tasks,data.projects[0].id,data.projects[0].cabinConstruction!.owners.forest).node);
    expect(
      data.tasks.filter((t) => old.tasks.some((o) => o.id === t.id)),
    ).toEqual(old.tasks);
    expect(data.activities).toEqual(old.activities);
    expect(data.personalScenes!.lin).toEqual(old.personalScenes.lin);
    expect(map.get(backup)).toBe(raw);
    expect(data.schemaRevision).toBe(10);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(data);
    expect(map.get(backup)).toBe(raw);
  });
  it("已有三种场景时不新增、不覆盖自定义名字、不重置后续进度", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const data = s.getSnapshot();
    data.projects[1].name = "自己的方寸之间";
    data.projects[1].boxHouseConstruction!.built.shell = 1;
    data.tasks.find((t) => t.projectId === data.projects[1].id)!.title =
      "用户编辑过的任务";
    const raw = JSON.stringify(data);
    map.set(key, raw);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(data);
    expect(map.has(backup)).toBe(false);
  });
  it("保留占用预设ID的项目和孤立任务，生成项目、任务、成果时避免冲突", () => {
    const old = createSeed();
    old.projects[0].id = "demo-pond";
    old.projects[0].sceneTemplate = "treehouse";
    old.tasks[0].id = "demo-pond-2-task-0";
    old.tasks[0].projectId = "demo-dollhouse";
    old.tasks[4].deliverables[0].id = "demo-pond-2-seed-4";
    const original = structuredClone(old);
    expect(ensureScenePresets(old)).toEqual(["dollhouse", "pond"]);
    expect(hasAllScenePresets(old)).toBe(true);
    expect(old.projects[0]).toEqual(original.projects[0]);
    expect(old.tasks.slice(0, original.tasks.length)).toEqual(original.tasks);
    expect(old.projects.find((p) => p.sceneTemplate === "pond")!.id).toBe(
      "demo-pond-2",
    );
    expect(old.projects.find((p) => p.sceneTemplate === "dollhouse")!.id).toBe(
      "demo-dollhouse-2",
    );
    expect(new Set(old.tasks.map((t) => t.id)).size).toBe(old.tasks.length);
    const results = old.tasks.flatMap((t) => t.deliverables.map((d) => d.id));
    expect(new Set(results).size).toBe(results.length);
    const complete = structuredClone(old);
    expect(ensureScenePresets(old)).toEqual([]);
    expect(old).toEqual(complete);
  });
  it("补齐保存失败时仍保留原始存档，不用空白示例替换用户数据", async () => {
    const old = createSeed();
    old.projects[0].name = "必须保留的项目";
    old.schemaRevision = 6;
    const raw = JSON.stringify(old);
    map.set(key, raw);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: () => {
        throw Error("quota");
      },
    });
    const { workspaceService: s } = await import("./workspaceService");
    expect(s.getSnapshot().projects[0].name).toBe("必须保留的项目");
    expect(map.get(key)).toBe(raw);
    expect(s.getLoadWarning()).toContain("未保存");
  });
  it("无法解析的旧存档不被自动覆盖", async () => {
    map.set(key, "{broken");
    const { workspaceService: s } = await import("./workspaceService");
    expect(s.getSnapshot().projects.filter(p=>!p.archived)).toHaveLength(3);
    expect(map.get(key)).toBe("{broken");
    expect(s.getLoadWarning()).toContain("无法读取");
  });
});
