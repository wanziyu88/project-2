import { expect, it } from "vitest";
import { englishWorkspace } from "./englishWorkspace";
import { createSeed } from "./seed";
import { ensureScenePresets, upgradeDemoProjects } from "./scenePresets";
import { syncPersonalForest } from "@/utils/personalForest";

it("shows legacy demo copy in English while keeping authored text and saved data intact", () => {
  const saved = createSeed();
  ensureScenePresets(saved);
  upgradeDemoProjects(saved);
  syncPersonalForest(saved);
  saved.tasks.push({
    ...saved.tasks[0],
    id: "user-created",
    title: "我自己的任务",
    description: "我的说明",
  });
  const before = structuredClone(saved);
  const view = englishWorkspace(saved);

  expect(view.projects.map(project => project.name)).toEqual([
    "Creative Workspace MVP", "Community Mutual Aid Guide", "Campus Exhibition Wayfinding",
  ]);
  expect(view.tasks[0].title).toBe("Map the creator journey and its pain points");
  expect(view.tasks.find(task => task.id === "task-5")?.description).toContain("Deliverable review pending.");
  expect(view.forestMemories?.lin[0].taskTitle).toBe("Define the review, assignment, and handoff workflow");
  expect(view.tasks.at(-1)).toEqual(saved.tasks.at(-1));
  expect(saved).toEqual(before);
});
