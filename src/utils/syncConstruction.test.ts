import { it, expect } from "vitest";
import { createCabinConstruction } from "./cabinProgress";
import { createSeed } from "@/services/seed";
import { ensureScenePresets } from "@/services/scenePresets";
import { migrateCalendar } from "@/services/calendarMigration";
import { migrateConstruction, syncConstruction } from "./syncConstruction";
import { progressOf } from "./progress";
import { resolveCabin } from "@/scene/cabin/cabinState";
import { resolveProgress } from "@/scene/boxhouse/boxHouseConfig";
import type { Project, Task } from "@/types";
function seed() {
  const w = createSeed();
  w.projects[0].sceneTemplate = "treehouse";
  w.projects[0].cabinConstruction = createCabinConstruction(
    w.projects[0],
    w.tasks,
    w.members,
  );
  ensureScenePresets(w);
  for (const project of w.projects) {
    const completed = w.tasks.find(task => task.projectId === project.id && task.status === "done")!;
    w.tasks.push({ ...completed, id: `calendar-demo-${project.id}-0`, assigneeId: "yu" });
  }
  migrateCalendar(w);
  return w;
}
function construction(p: Project) {
  return p.sceneTemplate === "pond"
    ? p.islandConstruction!
    : p.sceneTemplate === "dollhouse"
      ? p.boxHouseConstruction!
      : p.cabinConstruction!;
}
it("repairs stale nodes, unblocks demo primary modules and preserves percentages and forest", () => {
  const w = seed(),
    memories = structuredClone(w.forestMemories!.lin);
  const percentage = (project: Project) => progressOf(w.tasks.filter(t => t.projectId === project.id)).percent;
  const initial = w.projects.map(percentage);
  migrateConstruction(w);
  expect(w.projects.map(percentage)).toEqual(initial);
  expect(w.forestMemories!.lin).toEqual(memories);
  expect(
    resolveCabin(w.projects[0].cabinConstruction!.built).house,
  ).toBeGreaterThanOrEqual(0.3);
  expect(
    resolveProgress(
      w.projects.find((p) => p.sceneTemplate === "dollhouse")!
        .boxHouseConstruction!.built,
    ).lid,
  ).toBe(true);
  const snapshot = structuredClone(w);
  migrateConstruction(w);
  expect(w).toEqual(snapshot);
});
it.each([
  [0, 0],
  [2, 0],
  [3, 0.3],
  [5, 0.3],
  [6, 0.6],
  [9, 0.6],
  [10, 1],
])(
  "maps %i completed weight of 10 to node %s for all three scenes",
  (done, node) => {
    const w = seed();
    w.tasks = [];
    for (const p of w.projects.filter((p) => !p.archived))
      for (const owner of Object.values(construction(p).owners))
        for (let i = 0; i < 10; i++)
          w.tasks.push({
            id: `${p.id}-${owner}-${i}`,
            projectId: p.id,
            assigneeId: owner,
            title: "验收",
            description: "",
            status: i < done ? "done" : "todo",
            weight: 1,
            priority: "medium",
            deadline: "2026-11-01",
            comments: [],
            deliverables:
              i < done
                ? [
                    {
                      id: `r${i}`,
                      type: "text",
                      name: "成果",
                      content: "已验收",
                      createdAt: "2026-10-31",
                    },
                  ]
                : [],
          } as Task);
    // Begin from stale fully built caches to verify that nodes can also decrease.
    for (const p of w.projects.filter((p) => !p.archived))
      Object.keys(construction(p).built).forEach(
        (k) => ((construction(p).built as Record<string, number>)[k] = 1),
      );
    syncConstruction(w);
    for (const p of w.projects.filter((p) => !p.archived))
      expect(
        Object.values(construction(p).built).every((v) => v === node),
      ).toBe(true);
  },
);
it("recalculates transfer and invalid completion", () => {
  const w = seed();
  migrateConstruction(w);
  const p = w.projects.find((p) => p.sceneTemplate === "dollhouse")!,
    c = p.boxHouseConstruction!;
  w.tasks = w.tasks.filter((t) => t.projectId !== p.id);
  syncConstruction(w);
  expect(Object.values(c.built)).toEqual([0, 0, 0]);
  const t: Task = {
    id: "unique",
    projectId: p.id,
    assigneeId: c.owners.shell,
    title: "任务",
    description: "",
    status: "done",
    weight: 3,
    priority: "medium",
    deadline: "2026-11-01",
    comments: [],
    deliverables: [
      {
        id: "r",
        type: "text",
        name: "成果",
        content: "完成",
        createdAt: "2026-10-31",
      },
    ],
  };
  w.tasks.push(t);
  syncConstruction(w);
  expect(c.built.shell).toBe(1);
  t.assigneeId = c.owners.furniture;
  syncConstruction(w);
  expect(c.built.shell).toBe(0);
  expect(c.built.furniture).toBe(1);
  t.deliverables = [];
  syncConstruction(w);
  expect(c.built.furniture).toBe(0);
});
