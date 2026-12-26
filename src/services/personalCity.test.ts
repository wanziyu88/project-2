import { progressOf } from "@/utils/progress";
import { beforeEach, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
import { WORKSPACE_REVISION } from "./scenePresets";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import { personalProgress, personalTasks } from "@/utils/personalProgress";
import type { Deliverable, Task } from "@/types";

const key = "gridtogether-demo-v1";
const map = new Map<string, string>();
const storage = {
  getItem: (k: string) => map.get(k) ?? null,
  setItem: (k: string, v: string) => map.set(k, v),
};
const result: Deliverable = {
  id: "result",
  name: "成果",
  type: "text",
  content: "已完成并确认的成果",
  createdAt: "2026-10-06T10:00:00Z",
};
beforeEach(() => {
  map.clear();
  vi.stubGlobal("localStorage", storage);
  vi.resetModules();
});

it("迁移为个人城市时保留原任务、项目和装扮，并持久化备份与初始阶段", async () => {
  const old = createSeed();
  old.schemaRevision = 2;
  old.projects[0].name = "我的项目";
  old.members = old.members.filter((m) => m.id !== "he");
  old.tasks = old.tasks.filter((t) => t.assigneeId !== "he");
  old.tasks.find((t) => t.id === "task-5")!.title = "用户保存的任务名称";
  const raw = JSON.stringify(old);
  map.set(key, raw);
  const { workspaceService: s } = await import("./workspaceService");
  const current = s.getSnapshot();
  expect(
    current.tasks.filter((t) =>
      old.tasks.some((original) => original.id === t.id),
    ),
  ).toEqual(old.tasks);
  expect(current.projects[0].sceneStage).toBe(old.projects[0].sceneStage);
  expect(current.personalScenes?.lin).toEqual({
    stage: 2,
    completionSerial: 0,
  });
  expect(map.get("gridtogether-before-personal-city")).toBe(raw);
  expect(JSON.parse(map.get(key)!).schemaRevision).toBe(WORKSPACE_REVISION);
  const savedPet = current.companions!.lin;
  vi.resetModules();
  const { workspaceService: reload } = await import("./workspaceService");
  expect(reload.getSnapshot().companions!.lin).toEqual(savedPet);
  expect(reload.getSnapshot().personalScenes).toEqual(current.personalScenes);
});

it("个人汇总跨项目按权重计算，排除队友、孤立任务与重复任务", () => {
  const data = createSeed();
  data.projects.push({ ...data.projects[0], id: "second" });
  const base = data.tasks[0];
  data.tasks = [
    { ...base, id: "a", weight: 1, status: "done", deliverables: [result] },
    { ...base, id: "b", weight: 3, projectId: "second", status: "todo" },
    {
      ...base,
      id: "teammate",
      assigneeId: "yu",
      status: "done",
      deliverables: [result],
    },
    { ...base, id: "orphan", projectId: "missing" },
  ];
  data.tasks.push({ ...data.tasks[0] });
  expect(personalTasks(data).map((t) => t.id)).toEqual(["a", "b"]);
  expect(personalProgress(data)).toEqual({
    total: 4,
    completed: 1,
    percent: 25,
    stage: 1,
  });
});

it("有效完成一次同时保存原团队与个人城市，其他团队不变，刷新不重复", async () => {
  const { workspaceService: s } = await import("./workspaceService");
  const second = s.createSceneDemo("pond");
  const before = s.getSnapshot();
  const pending = s.getSnapshot().tasks.find(t=>t.id==="task-0")!;
  s.saveTask({...pending,assigneeId:"lin"});
  s.completeTask("task-0", result);
  const after = s.getSnapshot();
  expect(after.tasks).toHaveLength(before.tasks.length);
  expect(personalProgress(after)).toEqual(progressOf(personalTasks(after)));
  expect(after.personalScenes!.lin.stage).toBe(personalProgress(after).stage);
  expect(after.personalScenes!.lin.completionSerial).toBe(1);
  expect(after.projects[0].sceneStage).toBe(progressOf(after.tasks.filter(t => t.projectId === after.projects[0].id)).stage);
  expect(after.projects.find((p) => p.id === second)).toEqual(
    before.projects.find((p) => p.id === second),
  );
  expect(() => s.completeTask("task-0", result)).toThrow();
  vi.resetModules();
  const { workspaceService: reload } = await import("./workspaceService");
  expect(reload.getSnapshot()).toEqual(after);
});

it("队友成果不会推进本人的城市", async () => {
  const { workspaceService: s } = await import("./workspaceService");
  const before = s.getSnapshot().personalScenes!.lin;
  s.completeTask("task-2", result);
  expect(s.getSnapshot().personalScenes!.lin).toEqual(before);
});

it("编辑、删除、转派与新增只改变统计，不自动解锁或拆除城市", async () => {
  const { workspaceService: s } = await import("./workspaceService");
  const pending = s.getSnapshot().tasks.find(t=>t.id==="task-0")!;
  s.saveTask({...pending,assigneeId:"lin"});
  s.completeTask("task-0", result);
  const saved = s.getSnapshot().personalScenes!.lin;
  s.deleteTask("task-1");
  // Removing an unfinished task in one project does not finish the other presets.
  expect(personalProgress(s.getSnapshot())).toEqual(progressOf(personalTasks(s.getSnapshot())));
  expect(s.getSnapshot().personalScenes!.lin).toEqual(saved);
  s.setStatus("task-0", "in_progress");
  const task = s.getSnapshot().tasks.find((t) => t.id === "task-0")!;
  s.saveTask({ ...task, weight: 3 });
  s.saveTask({ ...task, assigneeId: "yu" });
  s.saveTask({ ...task, id: "new", weight: 3 });
  expect(s.getSnapshot().personalScenes!.lin).toEqual(saved);
  expect(() => s.saveTask({ ...task, id: "invalid", projectId: "" })).toThrow(
    "Choose a project for the task.",
  );
});

it("空任务和没有成果的完成状态不会建城；四舍五入100%不提前完工", () => {
  const data = createSeed();
  const base = data.tasks[0];
  data.tasks = [];
  expect(personalProgress(data)).toEqual({
    total: 0,
    completed: 0,
    percent: 0,
    stage: 0,
  });
  data.tasks = [{ ...base, status: "done", deliverables: [] }];
  expect(personalProgress(data).stage).toBe(0);
  data.tasks = Array.from({ length: 200 }, (_, i): Task => ({
    ...base,
    id: String(i),
    weight: 1,
    status: i === 199 ? "todo" : "done",
    deliverables: i === 199 ? [] : [result],
  }));
  expect(personalProgress(data).percent).toBe(100);
  expect(personalProgress(data).stage).toBe(6);
  data.tasks[199].status = "done";
  data.tasks[199].deliverables = [result];
  expect(personalProgress(data).stage).toBe(7);
});

it("存储失败时任务、成果、个人城市与团队场景全部保持原状", async () => {
  const { workspaceService: s } = await import("./workspaceService");
  const before = s.getSnapshot();
  vi.stubGlobal("localStorage", {
    ...storage,
    setItem: () => {
      throw Error("quota");
    },
  });
  expect(() => s.completeTask("task-0", result)).toThrow();
  expect(s.getSnapshot()).toEqual(before);
});

it("每次重新进入默认个人空间，切换团队和返回不会修改任务范围数据", async () => {
  const { useAppStore: store } = await import("@/store/useAppStore");
  expect(store.getState().space).toBe("personal");
  store.getState().setProject("sprout");
  expect(store.getState().space).toBe("team");
  store.getState().goPersonal();
  expect(store.getState().scope).toBe("mine");
  store.getState().setProject("sprout");
  vi.resetModules();
  const { useAppStore: fresh } = await import("@/store/useAppStore");
  expect(fresh.getState().space).toBe("personal");
});
