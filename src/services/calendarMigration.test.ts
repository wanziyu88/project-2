import { it, expect } from "vitest";
import { createSeed } from "./seed";
import { ensureScenePresets } from "./scenePresets";
import { migrateCalendar } from "./calendarMigration";
import { progressOf } from "@/utils/progress";
import { weekTasks } from "@/components/task/TaskCalendar";
it("calendar demo migration is stable and creates 12 memories with correct team ratios", () => {
  const w = createSeed();
  ensureScenePresets(w);
  migrateCalendar(w);
  expect(w.forestMemories?.lin).toHaveLength(12);
  expect(
    w.projects
      .filter((p) => !p.archived)
      .map(
        (p) => progressOf(w.tasks.filter((t) => t.projectId === p.id)).percent,
      ),
  ).toEqual([80, 65, 75]);
  const snapshot = structuredClone(w);
  migrateCalendar(w);
  expect(w).toEqual(snapshot);
});
it("weekly count excludes unscheduled and archived tasks and deduplicates crossing dates", () => {
  const w = createSeed(),
    t = w.tasks[0];
  t.scheduleStart = "2026-10-25";
  t.scheduleEnd = "2026-11-01";
  expect(
    weekTasks(
      [t, t, { ...t, id: "unscheduled", scheduleStart: undefined }],
      w.projects,
      new Date(2026, 9, 31),
    ),
  ).toHaveLength(1);
  w.projects[0].archived = true;
  expect(weekTasks([t], w.projects, new Date(2026, 9, 31))).toHaveLength(0);
});
