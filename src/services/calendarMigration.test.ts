import { it, expect } from "vitest";
import { createSeed } from "./seed";
import { ensureScenePresets, upgradeDemoProjects } from "./scenePresets";
import { migrateCalendar } from "./calendarMigration";
import { progressOf } from "@/utils/progress";
import { weekTasks } from "@/components/task/TaskCalendar";
it("calendar migration schedules the preset tasks without padding team progress", () => {
  const w = createSeed();
  ensureScenePresets(w);
  upgradeDemoProjects(w);
  migrateCalendar(w);
  expect(w.forestMemories?.lin).toHaveLength(12);
  expect(
    w.projects
      .filter((p) => !p.archived)
      .map(
        (p) => progressOf(w.tasks.filter((t) => t.projectId === p.id)).percent,
      ),
  ).toEqual([48, 48, 48]);
  expect(w.tasks.filter(t => !w.projects.find(p => p.id === t.projectId)?.archived)).toHaveLength(36);
  expect(w.tasks[0].scheduleStart).toBeDefined();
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
