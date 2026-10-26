import type { SceneTemplate, Workspace } from "@/types";
import { sceneConfig, sceneTemplates } from "@/scene/sceneConfig";
import { migrateCabin } from "@/utils/cabinProgress";
import { migrateBoxHouse } from "@/utils/boxHouseProgress";
import {
  createIslandConstruction,
  validCompletion,
} from "@/utils/islandProgress";
import { progressOf } from "@/utils/progress";
import { createSeed } from "./seed";

export const WORKSPACE_REVISION = 7;
export function hasAllScenePresets(value: Pick<Workspace, "projects">) {
  return sceneTemplates.every((template) =>
    value.projects.some((p) => (p.sceneTemplate || "treehouse") === template),
  );
}
function uniqueId(preferred: string, used: Set<string>) {
  let id = preferred,
    suffix = 2;
  while (used.has(id)) id = `${preferred}-${suffix++}`;
  used.add(id);
  return id;
}

/** Add only absent scene types; never rebuild or copy an existing user's project. */
export function ensureScenePresets(value: Workspace): SceneTemplate[] {
  if (hasAllScenePresets(value)) return [];
  const seed = createSeed(),
    added: SceneTemplate[] = [];
  const projectIds = new Set([
    ...value.projects.map((p) => p.id),
    ...value.tasks.map((t) => t.projectId),
  ]);
  const taskIds = new Set(value.tasks.map((t) => t.id));
  const resultIds = new Set(
    value.tasks.flatMap((t) => t.deliverables.map((d) => d.id)),
  );
  const rewarded = new Set(value.rewardedTaskIds || []);
  for (const template of sceneTemplates) {
    if (
      value.projects.some((p) => (p.sceneTemplate || "treehouse") === template)
    )
      continue;
    const id = uniqueId(`demo-${template}`, projectIds);
    const tasks = seed.tasks.map((source) => {
      const task = structuredClone(source);
      task.id = uniqueId(`${id}-${source.id}`, taskIds);
      task.projectId = id;
      const sourceIndex = seed.members.findIndex(
        (m) => m.id === task.assigneeId,
      );
      if (!value.members.some((m) => m.id === task.assigneeId))
        task.assigneeId =
          value.members[Math.max(0, sourceIndex) % value.members.length].id;
      task.deliverables = task.deliverables.map((d) => ({
        ...d,
        id: uniqueId(`${id}-${d.id}`, resultIds),
      }));
      return task;
    });
    const project = {
      ...structuredClone(seed.projects[0]),
      id,
      name: `${sceneConfig[template].name} · 体验项目`,
      sceneTemplate: template,
    };
    if (template === "treehouse") migrateCabin(project, tasks, value.members);
    else if (template === "dollhouse")
      migrateBoxHouse(project, tasks, value.members);
    else
      project.islandConstruction = createIslandConstruction(
        project,
        tasks,
        value.members,
      );
    project.sceneStage = progressOf(tasks, template).stage;
    value.projects.push(project);
    value.tasks.push(...tasks);
    for (const task of tasks) if (validCompletion(task)) rewarded.add(task.id);
    added.push(template);
  }
  value.rewardedTaskIds = [...rewarded];
  return added;
}
