import type { Project, SceneTemplate, Task, Workspace } from "@/types";
import { sceneTemplates } from "@/scene/sceneConfig";
import { migrateCabin } from "@/utils/cabinProgress";
import { migrateBoxHouse } from "@/utils/boxHouseProgress";
import {
  createIslandConstruction,
  validCompletion,
} from "@/utils/islandProgress";
import { progressOf } from "@/utils/progress";
import { projectMembers } from "@/utils/projectMembers";
import { createSeed, demoDate } from "./seed";
import { demoProjectPlan } from "./demoProjectPlan";

export const WORKSPACE_REVISION = 14;
export const presetBackupKey = "gridtogether-before-project-roster";

const legacySceneNames: Record<SceneTemplate, string> = {
  treehouse: "枫眠谷",
  dollhouse: "方寸之间",
  pond: "椰风屿",
};

export function legacyDemoProjectName(template: SceneTemplate) {
  return `${legacySceneNames[template]} · 体验项目`;
}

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

function legacyDemoTemplate(project: Project): SceneTemplate | undefined {
  if (project.archived || project.membership) return;
  const template = project.sceneTemplate ?? "treehouse";
  if (project.id === "sprout" && template === "treehouse" &&
    project.name === "让灵感落地 · 创意协作平台") return template;
  const demoId = /^demo-(treehouse|dollhouse|pond)(?:-\d+)?$/.exec(project.id);
  if (demoId?.[1] === template && (project.name === legacyDemoProjectName(template) ||
    (template === "pond" && project.name === "池塘生态 · 体验项目"))) return template;
}

export function hasLegacyDemoProject(value: Workspace) {
  return value.projects.some(legacyDemoTemplate);
}

function isConstructionPlaceholder(task: Task, project: Project, members: string[]) {
  const prefix = `calendar-demo-${project.id}-`;
  if (!task.id.startsWith(prefix)) return false;
  const suffix = task.id.slice(prefix.length);
  if (!/^\d+$/.test(suffix) || task.description !== "团队建设演示待办" ||
    task.weight !== 1 || task.priority !== "medium" || task.comments.length ||
    task.assigneeId !== members[Number(suffix) % members.length] ||
    task.deadline !== task.scheduleStart || task.deadline !== task.scheduleEnd) return false;
  if (!task.completedAt) {
    return task.status === "todo" && /^推进建设细节 \d+$/.test(task.title) && !task.deliverables.length;
  }
  const [result] = task.deliverables;
  return task.status === "done" && task.title === `完成建设验收 ${Number(suffix) + 1}` &&
    task.deliverables.length === 1 && result.id === `${task.id}-result` &&
    result.name === "验收记录" && result.type === "text" &&
    result.content === "建设细节已确认并归档。" && result.createdAt === task.completedAt;
}

/** Update recognizable presets in place while retaining authored tasks and submissions. */
export function upgradeDemoProjects(value: Workspace, projects = value.projects) {
  if (!projects.some(legacyDemoTemplate)) return;
  const seed = createSeed();
  const used = new Set(value.tasks.map(task => task.id));
  const retired = new Set<string>();
  for (const project of projects) {
    const template = legacyDemoTemplate(project);
    if (!template) continue;
    const plan = demoProjectPlan[template];
    const tasks = value.tasks.filter(task => task.projectId === project.id);
    const members = projectMembers(project, value.members).map(member => member.id);
    const newTasks: Task[] = [];
    const renamed = new Map<string, { oldTitle: string; task: Task; oldOutcome?: string }>();
    const previousProjectName = project.name;
    project.name = plan.name;
    if (["灵感发芽小队", demoTeamNames[template]].includes(project.teamName)) project.teamName = plan.team;
    if (project.description === seed.projects[0].description) project.description = plan.description;

    for (const [index, [title, assigneeId, category]] of plan.tasks.entries()) {
      if (!members.includes(assigneeId)) continue;
      const source = seed.tasks[index];
      if (!source) {
        const number = index - seed.tasks.length + 1;
        const deadline = demoDate(number);
        newTasks.push({
          id: uniqueId(`preset-delivery-${project.id}-${number}`, used),
          projectId: project.id,
          title, assigneeId, description: `任务分类 · ${category}`,
          status: "todo", deadline, scheduleStart: deadline, scheduleEnd: deadline,
          weight: 1, priority: "medium",
          deliverables: [], comments: [],
        });
        continue;
      }
      const preferredId = project.id === "sprout" ? source.id : `${project.id}-${source.id}`;
      const defaultTitles = [source.title, ...(index === 5 ? [coreTitles[template]] : [])];
      const task = tasks.find(item => (item.id === preferredId ||
        (item.id.startsWith(`${preferredId}-`) && /^\d+$/.test(item.id.slice(preferredId.length + 1)))) &&
        defaultTitles.includes(item.title) && item.description === source.description);
      if (!task) continue;
      const oldTitle = task.title;
      task.title = title;
      // Recognize pre-calendar, pre-construction and normalized versions of demo ownership.
      if ([source.assigneeId, assigneeId, ...(source.id === "task-he" ? ["chen", "an"] : []),
        ...(template === "dollhouse" && index === 6 ? ["yu"] : [])].includes(task.assigneeId))
        task.assigneeId = assigneeId;
      task.description = `任务分类 · ${category}${task.status === "done" ? "\n沿用原完成状态，交付成果待核验。" : ""}`;
      const oldResult = source.deliverables[0];
      const result = oldResult && task.deliverables.find(item => item.type === "text" &&
        (item.id === oldResult.id || item.id.startsWith(`${project.id}-${oldResult.id}`)) &&
        item.name === oldResult.name &&
        (item.content === oldResult.content || item.content === oldResult.content.replace(source.title, oldTitle)));
      const oldOutcome = result?.content;
      if (result) result.content = `预设成果记录：${title}。沿用原完成状态，交付成果待核验。`;
      renamed.set(task.id, { oldTitle, task, oldOutcome });
    }
    value.tasks.push(...newTasks);
    const placeholderMembers = members.filter(id => id !== "lin");
    for (const task of tasks)
      if (isConstructionPlaceholder(task, project, placeholderMembers)) retired.add(task.id);

    for (const records of Object.values(value.forestMemories ?? {})) {
      for (const record of records) {
        if (record.projectId !== project.id) continue;
        const change = renamed.get(record.taskId);
        if (!change) continue;
        if (record.projectName === previousProjectName) record.projectName = project.name;
        if (record.taskTitle === change.oldTitle ||
          (change.oldOutcome && record.outcome.includes(change.oldOutcome))) record.taskTitle = change.task.title;
        const result = change.task.deliverables[0];
        if (change.oldOutcome && result) record.outcome = record.outcome.replace(change.oldOutcome, result.content);
      }
    }
    for (const activity of value.activities) {
      if (activity.projectId !== project.id) continue;
      for (const { oldTitle, task } of renamed.values())
        activity.text = activity.text.replaceAll(`「${oldTitle}」`, `「${task.title}」`);
    }
  }
  value.tasks = value.tasks.filter(task => !retired.has(task.id));
  for (const [memberId, records] of Object.entries(value.forestMemories ?? {})) {
    value.forestMemories![memberId] = records.filter(record => !retired.has(record.taskId));
  }
}

export function schedulePreviouslyUndatedPresetTasks(value: Workspace) {
  for (const task of value.tasks) {
    const match = /^preset-delivery-(.+)-([1-3])$/.exec(task.id);
    if (!match || match[1] !== task.projectId || task.deadline || task.scheduleStart ||
      task.scheduleEnd || task.status !== "todo" || task.comments.length) continue;
    const project = value.projects.find(item => item.id === task.projectId);
    if (!project) continue;
    const plan = demoProjectPlan[project.sceneTemplate ?? "treehouse"];
    const number = Number(match[2]);
    const [title, assigneeId, category] = plan.tasks.slice(-3)[number - 1];
    if (task.title !== title || task.assigneeId !== assigneeId ||
      task.description !== `任务分类 · ${category}`) continue;
    task.deadline = task.scheduleStart = task.scheduleEnd = demoDate(number);
  }
}

/** Rename the original demo task and its historical copies without changing their IDs. */
export function refreshDemoNames(value: Workspace) {
  for (const project of value.projects) {
    const template = project.sceneTemplate ?? "treehouse";
    const original = project.id === "sprout" &&
      project.name === "让灵感落地 · 创意协作平台";
    const preset = /^demo-(treehouse|dollhouse|pond)(?:-\d+)?$/.test(project.id) &&
      project.name === legacyDemoProjectName(template);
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
      name: legacyDemoProjectName(template),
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
