import { memberIslandProgress } from "@/utils/islandProgress";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import { ensureScenePresets, hasAllScenePresets, presetBackupKey, WORKSPACE_REVISION } from "./scenePresets";
import { demoProjectPlan } from "./demoProjectPlan";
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
  it("归档指定日期验收项目并保留其他团队项目", async () => {
    const id = "462930ca-a2b4-423d-b85e-605f54eb508d";
    const { workspaceService } = await import("./workspaceService");
    const active = workspaceService.getSnapshot().projects.filter((p) => !p.archived);
    workspaceService.createProject({
      id,
      name: "日期保存验收",
      teamName: "灵感发芽小队",
      description: "",
      deadline: "2026-11-30",
      sceneStage: 0,
      sceneTemplate: "pond",
      colors: {},
    });

    vi.resetModules();
    const { workspaceService: reloaded } = await import("./workspaceService");
    const { projects } = reloaded.getSnapshot();
    expect(projects.filter((p) => !p.archived).map((p) => p.id)).toEqual(active.map((p) => p.id));
    expect(projects.find((p) => p.id === id)?.archived).toBe(true);
    const saved = JSON.parse(map.get(key)!) as ReturnType<typeof reloaded.getSnapshot>;
    expect(saved.projects.find((p) => p.id === id)?.archived).toBe(true);
  });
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
      const plan = demoProjectPlan[p.sceneTemplate!];
      expect([p.name, p.teamName]).toEqual([plan.name, plan.team]);
      expect(tasks.map(t => [t.title, t.assigneeId])).toEqual(plan.tasks.map(task => task.slice(0, 2)));
      expect(tasks.map(t => t.status)).toEqual([
        "in_progress", "in_progress", "todo", "todo", "done", "done", "done", "done", "done", "todo", "todo", "todo",
      ]);
      expect(tasks.slice(-3).every(t => t.deadline && t.scheduleStart === t.deadline && t.scheduleEnd === t.deadline)).toBe(true);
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
  it("升级旧项目时仅退役原样的占位任务，保留已编辑的任务、用户成果和备份", async () => {
    const old = createSeed();
    old.schemaRevision = 12;
    ensureScenePresets(old);
    const day = "2026-11-16";
    const id = "calendar-demo-sprout-0";
    const completedAt = day + "T00:00:00.000Z";
    const original = {
      ...old.tasks[0], id, assigneeId: "yu", title: "完成建设验收 1",
      description: "团队建设演示待办", weight: 1, status: "done", priority: "medium",
      deadline: day, scheduleStart: day, scheduleEnd: day, completedAt,
      deliverables: [{ id: id + "-result", type: "text", name: "验收记录",
        content: "建设细节已确认并归档。", createdAt: completedAt }],
    } as const;
    old.tasks.push({ ...original, deliverables: [...original.deliverables] });
    const authored = { ...original, id: "calendar-demo-sprout-1",
      assigneeId: "chen", title: "完成建设验收 2", deliverables: [{
        ...original.deliverables[0], id: "calendar-demo-sprout-1-result", content: "用户自己的验收成果",
      }] };
    old.tasks.push(authored);
    const revised = old.tasks.find(t => t.id === "task-4")!;
    revised.deliverables[0].content = "用户自己的访谈记录";
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService } = await import("./workspaceService");
    const current = workspaceService.getSnapshot();
    expect(map.get(presetBackupKey)).toBe(raw);
    expect(current.tasks.find(task => task.id === id)).toBeUndefined();
    expect(current.tasks.find(task => task.id === authored.id)).toEqual(authored);
    expect(current.tasks.find(task => task.id === revised.id)?.deliverables).toEqual(revised.deliverables);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(current);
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
    expect(data.schemaRevision).toBe(WORKSPACE_REVISION);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(data);
    expect(map.get(backup)).toBe(raw);
  });
  it("已有三种场景时不新增、不覆盖自定义名字、不重置后续进度", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const initial = s.getSnapshot();
    const pending = initial.tasks.find(t => t.projectId === initial.projects[1].id && t.assigneeId === "lin" && t.status === "todo")!;
    s.completeTask(pending.id, { id: "completed-shell", type: "text", name: "成果", content: "已确认指引", createdAt: "2026-11-16T00:00:00Z" });
    const data = s.getSnapshot();
    data.projects[1].name = "自己的方寸之间";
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
    expect(s.getLoadWarning()).toContain("Upgrade not saved");
  });
  it("无法解析的旧存档不被自动覆盖", async () => {
    map.set(key, "{broken");
    const { workspaceService: s } = await import("./workspaceService");
    expect(s.getSnapshot().projects.filter(p=>!p.archived)).toHaveLength(3);
    expect(map.get(key)).toBe("{broken");
    expect(s.getLoadWarning()).toContain("Couldn't read local data");
  });
});
