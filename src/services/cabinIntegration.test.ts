import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed as baseSeed } from "./seed";
import { WORKSPACE_REVISION } from "./scenePresets";
// Freeze calendar fixtures in legacy migration tests; the calendar migration has its own suite.
const createSeed = () => ({ ...baseSeed(), calendarRevision: 2, sceneProgressRevision: 1 });
import { projectMembers } from "@/utils/projectMembers";
import {
  createCabinConstruction,
  hasValidCabinConstruction,
} from "@/utils/cabinProgress";
import { CABIN_MODULES, resolveCabin } from "@/scene/cabin/cabinState";
import type { Deliverable, Project } from "@/types";
const map = new Map<string, string>(),
  key = "gridtogether-demo-v1";
const result: Deliverable = {
  id: "result",
  name: "建设成果",
  type: "text",
  content: "完成并确认",
  createdAt: "2026-10-26T00:00:00Z",
};
beforeEach(() => {
  map.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  });
  vi.resetModules();
});
describe("枫眠谷四人建设接入", () => {
  it("备份迁移第五人任务，保留所有任务成果和活动，重载不重复迁移", async () => {
    const old = createSeed();
    old.schemaRevision = 5;
    Object.assign(old.projects[0], {
      sceneTemplate: "treehouse",
      name: "林间树屋 · 体验项目",
      sceneStage: 7,
    });
    const raw = JSON.stringify(old);
    map.set(key, raw);
    const { workspaceService: s } = await import("./workspaceService");
    const data = s.getSnapshot(),
      p = data.projects[0];
    expect(p.name).toBe("枫眠谷 · 体验项目");
    expect(data.schemaRevision).toBe(WORKSPACE_REVISION);
    expect(projectMembers(p, data.members).map((m) => m.id)).toEqual([
      "lin",
      "yu",
      "chen",
      "an",
    ]);
    expect(data.members).toHaveLength(5);
    expect(
      data.tasks
        .filter((t) => old.tasks.some((original) => original.id === t.id))
        .map((t) => ({ ...t, assigneeId: "" })),
    ).toEqual(old.tasks.map((t) => ({ ...t, assigneeId: "" })));
    expect(data.tasks.find((t) => t.id === "task-he")?.assigneeId).toBe("an");
    expect(data.activities).toEqual(old.activities);
    expect(p.cabinConstruction?.built.forest).toBe(0); // Legacy overall stage must not invent four equal module states.
    expect(map.get("gridtogether-before-fengmian-valley")).toBe(raw);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(data);
    expect(map.get("gridtogether-before-fengmian-valley")).toBe(raw);
  });
  it("修复重复归属，保留有效归属和已建节点，顺序变化不改变负责人", () => {
    const d = createSeed(),
      p: Project = {
        ...d.projects[0],
        sceneTemplate: "treehouse",
        cabinConstruction: {
          owners: { forest: "yu", stairs: "yu", house: "chen", details: "an" },
          built: { forest: 0.6, stairs: 0.3, house: 1, details: 0 },
        },
      };
    p.cabinConstruction = createCabinConstruction(p, d.tasks, d.members);
    expect(p.cabinConstruction.owners.forest).toBe("yu");
    expect(new Set(Object.values(p.cabinConstruction.owners)).size).toBe(4);
    expect(p.cabinConstruction.built).toEqual({
      forest: 0.6,
      stairs: 0.3,
      house: 1,
      details: 0,
    });
    expect(hasValidCabinConstruction(p, d.members)).toBe(true);
    expect(createCabinConstruction(p, [], [...d.members].reverse())).toEqual(
      p.cabinConstruction,
    );
  });
  it("四人独立跨越30/60/100%，只推进当前项目对应模块并原子保存", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const islandId = s.createSceneDemo("pond"),
      boxId = s.createSceneDemo("dollhouse");
    s.createProject({
      id: "cabin",
      name: "四人小屋",
      sceneTemplate: "treehouse",
      teamName: "小队",
      description: "",
      deadline: "",
      sceneStage: 0,
      colors: {},
    });
    const initial = s.getSnapshot(),
      base = initial.tasks[0];
    const otherProjects = initial.projects.filter((p) =>
      [islandId, boxId].includes(p.id),
    );
    const p = initial.projects.find((p) => p.id === "cabin")!;
    for (const id of CABIN_MODULES)
      for (let i = 0; i < 10; i++)
        s.saveTask({
          ...base,
          id: `${id}-${i}`,
          projectId: p.id,
          assigneeId: p.cabinConstruction!.owners[id],
          status: "todo",
          weight: 1,
          deliverables: [],
        });
    const expected = { forest: 0, stairs: 0, house: 0, details: 0 };
    for (const id of CABIN_MODULES)
      for (let i = 0; i < 10; i++) {
        s.completeTask(`${id}-${i}`, { ...result, id: `r-${id}-${i}` });
        expected[id] = i < 2 ? 0 : i < 5 ? 0.3 : i < 9 ? 0.6 : 1;
        expect(
          s.getSnapshot().projects.find((p) => p.id === "cabin")!
            .cabinConstruction!.built,
        ).toEqual(expected);
      }
    expect(
      s.getSnapshot().projects.filter((p) => [islandId, boxId].includes(p.id)),
    ).toEqual(otherProjects);
    expect(
      projectMembers(
        otherProjects.find((p) => p.id === islandId),
        s.getSnapshot().members,
      ),
    ).toHaveLength(5);
    expect(
      projectMembers(
        otherProjects.find((p) => p.id === boxId),
        s.getSnapshot().members,
      ),
    ).toHaveLength(3);
    expect(
      JSON.parse(map.get(key)!).projects.find((p: Project) => p.id === "cabin")
        .cabinConstruction.built,
    ).toEqual(expected);
    expect(resolveCabin(expected).wildlifeMotion).toBe(true);
  });
  it("拒绝第五人、保持已赚节点，重复成果不重复奖励，保存失败无部分提交", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const id = s.createSceneDemo("treehouse"),
      d = s.getSnapshot();
    const task = { ...d.tasks.find(t => t.projectId === id && t.status !== "done")!, assigneeId: "lin" };
    expect(() => s.saveTask({ ...task, assigneeId: "he" })).toThrow("four Maple Hollow members");
    s.saveTask(task);
    s.completeTask(task.id, result);
    const built = s
      .getSnapshot()
      .projects.find((p) => p.id === id)!.cabinConstruction;
    const pet = s.getSnapshot().companions!.lin.completedTaskIds;
    s.setStatus(task.id, "in_progress");
    s.completeTask(task.id, { ...result, id: "again" });
    expect(
      s.getSnapshot().projects.find((p) => p.id === id)!.cabinConstruction,
    ).toEqual(built);
    expect(s.getSnapshot().companions!.lin.completedTaskIds).toEqual(pet);
    s.saveTask({ ...task, id: "extra", status: "todo", deliverables: [] });
    s.deleteTask("extra");
    expect(
      s.getSnapshot().projects.find((p) => p.id === id)!.cabinConstruction,
    ).toEqual(built);
    s.saveTask({ ...task, id: "quota", status: "todo", deliverables: [] });
    const before = s.getSnapshot();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: () => {
        throw Error("quota");
      },
    });
    expect(() => s.completeTask("quota", result)).toThrow();
    expect(s.getSnapshot()).toEqual(before);
  });
});
