import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import { boxHouseMembers } from "@/utils/boxHouseProgress";
import type { Deliverable, Task } from "@/types";
const map = new Map<string, string>();
const key = "gridtogether-demo-v1";
const result: Deliverable = {
  id: "result",
  name: "建设成果",
  type: "text",
  content: "完成并确认",
  createdAt: "2026-10-22T00:00:00Z",
};
beforeEach(() => {
  map.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
  vi.resetModules();
});
describe("方寸之间三人项目接入", () => {
  it("备份并迁移旧项目，保留任务成果，只调整额外成员的归属", async () => {
    const old = createSeed();
    old.schemaRevision = 4;
    Object.assign(old.projects[0], {
      sceneTemplate: "dollhouse",
      name: "玩偶之家 · 体验项目",
    });
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService: s } = await import("./workspaceService");
    const data = s.getSnapshot(),
      p = data.projects[0];
    expect(p.name).toBe("方寸之间 · 体验项目");
    expect(boxHouseMembers(p, data.members).map((m) => m.id)).toEqual([
      "lin",
      "yu",
      "chen",
    ]);
    expect(
      data.tasks
        .filter((t) => old.tasks.some((original) => original.id === t.id))
        .map((t) => ({ ...t, assigneeId: "" })),
    ).toEqual(old.tasks.map((t) => ({ ...t, assigneeId: "" })));
    expect(
      data.tasks.filter(
        (t) => t.projectId === p.id && ["an", "he"].includes(t.assigneeId),
      ),
    ).toHaveLength(0);
    expect(data.activities).toEqual(old.activities);
    expect(map.get("gridtogether-before-fangcun")).toBe(raw);
    vi.resetModules();
    const { workspaceService: r } = await import("./workspaceService");
    expect(r.getSnapshot()).toEqual(data);
    expect(map.get("gridtogether-before-fangcun")).toBe(raw);
  });
  it("三个模块分别经过 30/60/100%，不串改海岛或其他成员的模块", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const island = s.createSceneDemo("pond");
    s.createProject({
      id: "box",
      name: "方寸之间",
      description: "",
      teamName: "三人小队",
      sceneTemplate: "dollhouse",
      sceneStage: 0,
      colors: {},
      deadline: "",
    });
    const initial = s.getSnapshot(),
      islandBefore = initial.projects.find((p) => p.id === island);
    const template = initial.tasks[0];
    for (const member of ["lin", "yu", "chen"])
      for (let i = 0; i < 10; i++)
        s.saveTask({
          ...template,
          id: `${member}-${i}`,
          projectId: "box",
          assigneeId: member,
          weight: 1,
          status: "todo",
          deliverables: [],
        });
    const built = () =>
      s.getSnapshot().projects.find((p) => p.id === "box")!
        .boxHouseConstruction!.built;
    for (let i = 0; i < 10; i++) {
      s.completeTask(`lin-${i}`, { ...result, id: `r-${i}` });
      expect(built()).toEqual({
        shell: i < 2 ? 0 : i < 5 ? 0.3 : i < 9 ? 0.6 : 1,
        furniture: 0,
        details: 0,
      });
    }
    s.completeTask("yu-0", result);
    expect(built().furniture).toBe(0);
    expect(s.getSnapshot().projects.find((p) => p.id === island)).toEqual(
      islandBefore,
    );
    expect(boxHouseMembers(islandBefore, s.getSnapshot().members)).toHaveLength(
      5,
    );
    expect(
      JSON.parse(map.get(key)!).projects.find(
        (p: { id: string }) => p.id === "box",
      ).boxHouseConstruction.built,
    ).toEqual(built());
  });
  it("拒绝第四人分配并按任务变化同步模块", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const id = s.createSceneDemo("dollhouse"),
      before = s.getSnapshot();
    const template = before.tasks.find(t=>t.projectId===id)!;
    const task:Task={...template,id:"box-pending",assigneeId:"lin",status:"todo",deliverables:[]};
    s.saveTask(task);
    expect(() => s.saveTask({ ...task, assigneeId: "an" })).toThrow("three Pocket House members");
    s.completeTask(task.id, result);
    const built = s
      .getSnapshot()
      .projects.find((p) => p.id === id)!.boxHouseConstruction;
    s.saveTask({ ...task, id: "extra", weight: 3 });
    s.deleteTask("extra");
    s.setStatus(task.id, "in_progress");
    s.completeTask(task.id, { ...result, id: "again" });
    expect(
      s.getSnapshot().projects.find((p) => p.id === id)!.boxHouseConstruction,
    ).toEqual(built);
    const custom: Task = {
      ...task,
      id: "custom",
      assigneeId: "chen",
      status: "todo",
      deliverables: [],
    };
    s.saveTask(custom);
    const unchanged = s.getSnapshot();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: () => {
        throw Error("quota");
      },
    });
    expect(() => s.completeTask(custom.id, result)).toThrow();
    expect(s.getSnapshot()).toEqual(unchanged);
  });
});
