import { memberIslandProgress } from "@/utils/islandProgress";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import type { Deliverable, Task } from "@/types";
const map = new Map<string, string>();
const key = "gridtogether-demo-v1";
const result: Deliverable = {
  id: "result",
  name: "成果",
  type: "text",
  content: "已完成并确认",
  createdAt: "2026-10-18T12:00:00Z",
};
beforeEach(() => {
  map.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
  vi.resetModules();
});
describe("island integration and stored progress", () => {
  it("backs up and repairs a malformed stored mapping without replacing user projects", async () => {
    const old = createSeed();
    old.schemaRevision = 4;
    old.projects[0] = {
      ...old.projects[0],
      sceneTemplate: "pond",
      name: "保留我的项目",
      islandConstruction: {
        owners: {
          water: "lin",
          beach: "lin",
          house: "lin",
          palms: "an",
          details: "he",
        },
        built: { water: 0.3, beach: 0, house: 0.6, palms: 1, details: 0 },
      },
    };
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService: s } = await import("./workspaceService");
    const saved = s.getSnapshot();
    expect(saved.projects[0].name).toBe("保留我的项目");
    expect(
      saved.tasks.filter((t) =>
        old.tasks.some((original) => original.id === t.id),
      ),
    ).toEqual(old.tasks);
    expect(
      new Set(Object.values(saved.projects[0].islandConstruction!.owners)).size,
    ).toBe(5);
    expect(saved.projects[0].islandConstruction!.built.house).toBe(memberIslandProgress(saved.tasks,saved.projects[0].id,saved.projects[0].islandConstruction!.owners.house).node);
    expect(map.get("gridtogether-before-yefeng-isle")).toBe(raw);
    expect(s.getLoadWarning()).toContain("Review Scene & Progress");
    expect(JSON.parse(map.get(key)!)).toEqual(saved);
  });
  it("migrates an old four-person pond without changing tasks, backing up once", async () => {
    const old = createSeed();
    old.members = old.members.filter((m) => m.id !== "he");
    old.tasks = old.tasks.filter((t) => t.assigneeId !== "he");
    old.schemaRevision = 3;
    Object.assign(old.projects[0], {
      sceneTemplate: "pond",
      name: "池塘生态 · 体验项目",
      sceneStage: 6,
    });
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService: s } = await import("./workspaceService");
    const current = s.getSnapshot();
    expect(
      current.tasks.filter((t) =>
        old.tasks.some((original) => original.id === t.id),
      ),
    ).toEqual(old.tasks);
    expect(current.members).toHaveLength(5);
    expect(current.projects[0].name).toBe("椰风屿 · 体验项目");
    expect(current.projects[0].sceneStage).toBe(6);
    expect(current.projects[0].islandConstruction!.built.house).toBe(0);
    expect(current.projects[0].islandConstruction!.built.details).toBe(0);
    expect(map.get("gridtogether-before-yefeng-isle")).toBe(raw);
    vi.resetModules();
    const { workspaceService: r } = await import("./workspaceService");
    expect(r.getSnapshot()).toEqual(current);
    expect(map.get("gridtogether-before-yefeng-isle")).toBe(raw);
  });
  it("updates only the owner module and persists it with city, pet and result", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const id = s.createSceneDemo("pond");
    const template=s.getSnapshot().tasks.find(t=>t.projectId===id)!;
    s.saveTask({...template,id:"owner-pending",assigneeId:"lin",status:"todo",deliverables:[]});
    const before = s.getSnapshot();
    const task = before.tasks.find(
      (t) =>
        t.projectId === id && t.assigneeId === "lin" && t.status !== "done",
    )!;
    s.completeTask(task.id, result);
    const after = s.getSnapshot();
    const prior = before.projects.find((p) => p.id === id)!.islandConstruction!;
    const built = after.projects.find((p) => p.id === id)!.islandConstruction!
      .built;
    expect(built).toEqual({ ...prior.built, house: memberIslandProgress(after.tasks,id,"lin").node });
    expect(after.personalScenes!.lin.completionSerial).toBe(
      before.personalScenes!.lin.completionSerial + 1,
    );
    expect(after.companions!.lin.completedTaskIds).toContain(task.id);
    expect(JSON.parse(map.get(key)!)).toEqual(after);
    expect(after.projects[0]).toEqual(before.projects[0]);
  });
  it("reopening tasks recalculates the owner node without repeating city rewards",async()=>{
    const {workspaceService:s}=await import("./workspaceService");const id=s.createSceneDemo("pond");
    const t=s.getSnapshot().tasks.find(t=>t.projectId===id&&t.assigneeId==="lin"&&t.status==="done")!;
    const serial=s.getSnapshot().personalScenes!.lin.completionSerial;
    s.setStatus(t.id,"in_progress");
    expect(s.getSnapshot().projects.find(p=>p.id===id)!.islandConstruction!.built.house).toBe(memberIslandProgress(s.getSnapshot().tasks,id,"lin").node);
    s.completeTask(t.id,result);expect(s.getSnapshot().personalScenes!.lin.completionSerial).toBe(serial);
    expect(s.getSnapshot().projects.find(p=>p.id===id)!.islandConstruction!.built.house).toBe(memberIslandProgress(s.getSnapshot().tasks,id,"lin").node);
  });
  it.each(["status", "editor"])(
    "routes the %s completion path through the same transaction",
    async (path) => {
      const { workspaceService: s } = await import("./workspaceService");
      s.createProject({
        id: "fresh",
        sceneTemplate: "pond",
        name: "新岛",
        description: "",
        teamName: "小队",
        deadline: "",
        colors: {},
        sceneStage: 0,
      });
      const task: Task = {
        ...s.getSnapshot().tasks[0],
        id: "fresh-task",
        projectId: "fresh",
        assigneeId: "lin",
        status: "todo",
        deliverables: [result],
      };
      s.saveTask(task);
      if (path === "status") s.setStatus(task.id, "done");
      else s.saveTask({ ...task, status: "done" });
      expect(
        s.getSnapshot().projects.find((p) => p.id === "fresh")!
          .islandConstruction!.built.house,
      ).toBe(1);
      s.setStatus(task.id, "in_progress");
      s.setStatus(task.id, "done");
      expect(s.getSnapshot().personalScenes!.lin.completionSerial).toBe(1);
    },
  );
  it("keeps all state intact when saving a completion or migration fails", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const id = s.createSceneDemo("pond");
    const before = s.getSnapshot();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: () => {
        throw Error("quota");
      },
    });
    const task = before.tasks.find(
      (t) => t.projectId === id && t.status !== "done",
    )!;
    expect(() => s.completeTask(task.id, result)).toThrow();
    expect(s.getSnapshot()).toEqual(before);
  });
});
