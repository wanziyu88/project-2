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

export const WORKSPACE_REVISION = 10;

const demoTeamNames: Record<SceneTemplate, string> = {
  treehouse: "枫林营造队",
  dollhouse: "方寸造物社",
  pond: "椰风探岛队",
};

const originalCoreTitle = "明确产品核心功能";
const coreTitles: Record<SceneTemplate, string> = {
  treehouse: "梳理团队协作流程",
  dollhouse: "确认箱屋开合交互",
  pond: "规划海岛建设节点",
};

/** Rename the original demo task and its historical copies without changing their IDs. */
export function refreshDemoNames(value: Workspace) {
  for (const project of value.projects) {
    const template = project.sceneTemplate ?? "treehouse";
    const original = project.id === "sprout" &&
      project.name === "让灵感落地 · 创意协作平台";
    const preset = /^demo-(treehouse|dollhouse|pond)(?:-\d+)?$/.test(project.id) &&
      project.name === `${sceneConfig[template].name} · 体验项目`;
    if (!original && !preset) continue;
    if (project.teamName === "灵感发芽小队")
      project.teamName = demoTeamNames[template];

    const taskId = original ? "task-5" : `${project.id}-task-5`;
    const title = coreTitles[template];
    const task = value.tasks.find((item) =>
      item.projectId === project.id && item.title === originalCoreTitle &&
      (item.id === taskId || (preset && item.id.startsWith(`${taskId}-`) &&
        /^\d+$/.test(item.id.slice(taskId.length + 1)))),
    );
    if (!task) continue;

    const oldOutcome = `${originalCoreTitle}已完成。示例成果：团队已讨论并确认本阶段方向，下一阶段按项目计划推进。`;
    const newOutcome = title + oldOutcome.slice(originalCoreTitle.length);
    task.title = title;
    for (const result of task.deliverables) {
      if (result.type === "text" && result.content === oldOutcome)
        result.content = newOutcome;
    }
    for (const records of Object.values(value.forestMemories ?? {})) {
      for (const record of records) {
        if (record.taskId !== task.id || record.projectId !== project.id) continue;
        if (record.taskTitle === originalCoreTitle) record.taskTitle = title;
        record.outcome = record.outcome.replace(oldOutcome, newOutcome);
      }
    }
    for (const activity of value.activities) {
      if (activity.projectId === project.id)
        activity.text = activity.text.replaceAll(`「${originalCoreTitle}」`, `「${title}」`);
    }
  }
}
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
