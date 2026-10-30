import { syncPersonalForest } from "@/utils/personalForest";
import type { ForestMemory } from "@/scene/forest/forestState";
import {
  advanceBoxHouse,
  migrateBoxHouse,
  boxHouseMembers,
  hasValidBoxHouseConstruction,
} from "@/utils/boxHouseProgress";
import {
  MODULES as BOX_MODULES,
  NODES as BOX_NODES,
} from "@/scene/boxhouse/boxHouseConfig";
import { useSyncExternalStore } from "react";
import type {
  Workspace,
  Task,
  Deliverable,
  Project,
  Companion,
  SceneTemplate,
} from "@/types";
import { createSeed } from "./seed";
import { progressOf } from "@/utils/progress";
import { sceneConfig } from "@/scene/sceneConfig";
import { companionOf } from "@/utils/companion";
import { personalProgress } from "@/utils/personalProgress";
import {
  advanceIsland,
  createIslandConstruction,
  FIFTH_MEMBER,
  validCompletion,
  hasValidIslandConstruction,
} from "@/utils/islandProgress";
import { MODULES, NODES } from "@/scene/island/islandConfig";
import {
  advanceCabin,
  migrateCabin,
  hasValidCabinConstruction,
} from "@/utils/cabinProgress";
import { projectMembers } from "@/utils/projectMembers";
import { CABIN_COPY, CABIN_NODES } from "@/scene/cabin/cabinState";
import {
  ensureScenePresets,
  hasAllScenePresets,
  WORKSPACE_REVISION,
} from "./scenePresets";
const KEY = "gridtogether-demo-v1";
const listeners = new Set<() => void>();
let loadWarning = "";
function load(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const value = JSON.parse(raw);
      if (
        value.version === 1 &&
        Array.isArray(value.tasks) &&
        Array.isArray(value.projects) &&
        value.members?.length
      ) {
        if (!value.schemaRevision) {
          try {
            localStorage.setItem("gridtogether-before-immersive", raw);
          } catch {
            loadWarning =
              "旧数据已保留并载入，但浏览器空间不足，无法另存迁移备份。请先导出本地数据。";
          }
        }
        for (const project of value.projects) {
          project.sceneTemplate ??= "treehouse";
          project.sceneStage ??= progressOf(
            value.tasks.filter((t: Task) => t.projectId === project.id),
          ).stage;
        }
        const cityMigration = !value.personalScenes || value.schemaRevision < 3;
        const forestMigration = !value.forestMemories;
        if (forestMigration) {
          try {
            if (!localStorage.getItem("gridtogether-before-personal-forest"))
              localStorage.setItem("gridtogether-before-personal-forest", raw);
          } catch {
            loadWarning = "森林迁移备份暂时无法保存，请先导出本地数据。";
          }
        }
        const migration =
          forestMigration ||
          cityMigration ||
          !value.rewardedTaskIds ||
          value.schemaRevision < WORKSPACE_REVISION ||
          !hasAllScenePresets(value) ||
          value.projects.some(
            (p: Project) =>
              (p.sceneTemplate || "treehouse") === "treehouse" &&
              (!hasValidCabinConstruction(p, value.members) ||
                value.tasks.some(
                  (t: Task) =>
                    t.projectId === p.id &&
                    !projectMembers(p, value.members).some(
                      (m) => m.id === t.assigneeId,
                    ),
                )),
          ) ||
          value.projects.some(
            (p: Project) =>
              p.sceneTemplate === "dollhouse" &&
              (!hasValidBoxHouseConstruction(p, value.members) ||
                value.tasks.some(
                  (t: Task) =>
                    t.projectId === p.id &&
                    !boxHouseMembers(p, value.members).some(
                      (m) => m.id === t.assigneeId,
                    ),
                )),
          ) ||
          new Set(value.members.map((m: { id: string }) => m.id)).size < 5 ||
          value.projects.some(
            (p: Project) =>
              p.sceneTemplate === "pond" &&
              !hasValidIslandConstruction(p, value.members),
          );
        if (cityMigration) {
          try {
            localStorage.setItem("gridtogether-before-personal-city", raw);
          } catch {
            loadWarning =
              "旧数据已载入，但无法另存迁移备份。请先导出本地数据。";
          }
        }
        if (migration) {
          try {
            if (!localStorage.getItem("gridtogether-before-yefeng-isle"))
              localStorage.setItem("gridtogether-before-yefeng-isle", raw);
          } catch {
            loadWarning =
              "旧数据已载入，但无法另存椰风屿升级备份。请先导出本地数据。";
          }
        }
        if (
          migration &&
          value.projects.some((p: Project) => p.sceneTemplate === "dollhouse")
        ) {
          try {
            if (!localStorage.getItem("gridtogether-before-fangcun"))
              localStorage.setItem("gridtogether-before-fangcun", raw);
          } catch {
            loadWarning =
              "原数据已载入，但无法保存方寸之间升级备份，请导出本地数据。";
          }
        }
        if (
          migration &&
          value.projects.some(
            (p: Project) => (p.sceneTemplate || "treehouse") === "treehouse",
          )
        ) {
          try {
            if (!localStorage.getItem("gridtogether-before-fengmian-valley"))
              localStorage.setItem("gridtogether-before-fengmian-valley", raw);
          } catch {
            loadWarning =
              "原数据已载入，但无法保存枫眠谷升级备份，请导出本地数据。";
          }
        }
        if (!hasAllScenePresets(value)) {
          try {
            if (!localStorage.getItem("gridtogether-before-scene-presets"))
              localStorage.setItem("gridtogether-before-scene-presets", raw);
          } catch {
            loadWarning =
              "原数据已载入，但无法保存体验项目补齐前的备份，请导出本地数据。";
          }
        }
        const normalized = normalize(value);
        if (migration) {
          try {
            localStorage.setItem(KEY, JSON.stringify(normalized));
          } catch {
            loadWarning =
              "原有数据已载入，本次升级暂未保存。请释放浏览器空间后重试。";
          }
        }
        return normalized;
      }
      throw Error("invalid");
    }
  } catch {
    loadWarning = "上次的本地数据无法读取，已载入示例。新的操作会重新保存。";
  }
  const initial = normalize(createSeed());
  if (!loadWarning) {
    try {
      localStorage.setItem(KEY, JSON.stringify(initial));
    } catch {
      loadWarning =
        "三个体验项目已载入，但浏览器暂时无法保存，新操作前请检查存储空间。";
    }
  }
  return initial;
}
function normalize(value: Workspace) {
  if (new Set(value.members.map((m) => m.id)).size < 5) {
    const candidates = [FIFTH_MEMBER, ...createSeed().members];
    for (const member of candidates) {
      if (new Set(value.members.map((m) => m.id)).size >= 5) break;
      if (!value.members.some((m) => m.id === member.id))
        value.members.push(structuredClone(member));
    }
  }
  for (const project of value.projects) project.sceneTemplate ??= "treehouse";
  value.companions ??= {};
  value.personalScenes ??= {};
  for (const member of value.members) {
    value.companions[member.id] ??= companionOf(value, member);
    value.personalScenes[member.id] ??= {
      stage: personalProgress(value, member.id).stage,
      completionSerial: 0,
    };
  }
  value.rewardedTaskIds ??= [
    ...new Set([
      ...value.tasks.filter(validCompletion).map((t) => t.id),
      ...Object.values(value.companions).flatMap((p) => p.completedTaskIds),
    ]),
  ];
  for (const project of value.projects) {
    if (project.sceneTemplate !== "pond") continue;
    const saved = project.islandConstruction;
    const validOwners = hasValidIslandConstruction(project, value.members);
    if (saved && !validOwners)
      loadWarning =
        "椰风屿的建设归属存在缺失或重复，已保留有效归属并补齐，请在场景与进度中核对。";
    project.islandConstruction = createIslandConstruction(
      project,
      value.tasks,
      value.members,
    );
    if (project.name === "池塘生态 · 体验项目")
      project.name = "椰风屿 · 体验项目";
  }
  if (
    (value.schemaRevision || 0) < 4 &&
    value.projects.some((p) => p.sceneTemplate === "pond") &&
    !loadWarning
  )
    loadWarning = "场景已升级为椰风屿，按成员现有成果生成建设状态。";
  for (const project of value.projects)
    if (project.sceneTemplate === "dollhouse")
      migrateBoxHouse(project, value.tasks, value.members);
  for (const project of value.projects)
    if (project.sceneTemplate === "treehouse")
      migrateCabin(project, value.tasks, value.members);
  ensureScenePresets(value);
  value.schemaRevision = WORKSPACE_REVISION;
  syncPersonalForest(value);
  return value;
}
let data = load();
function commit(next: Workspace) {
  syncPersonalForest(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw Error("浏览器存储空间不足，未保存这次更改。请先导出数据。");
  }
  data = next;
  listeners.forEach((fn) => fn());
}
function activity(
  next: Workspace,
  projectId: string,
  memberId: string,
  text: string,
) {
  next.activities.unshift({
    id: crypto.randomUUID(),
    projectId,
    memberId,
    text,
    createdAt: new Date().toISOString(),
  });
}
function finishTask(next: Workspace, task: Task) {
  task.completedAt ??= new Date().toISOString();
  const project = next.projects.find((p) => p.id === task.projectId)!;
  if (!validCompletion(task)) throw Error("请先提交有效成果，再完成任务。");
  if (next.rewardedTaskIds!.includes(task.id)) {
    activity(
      next,
      task.projectId,
      task.assigneeId,
      `确认完成了「${task.title}」`,
    );
    return;
  }
  next.rewardedTaskIds!.push(task.id);
  activity(
    next,
    task.projectId,
    task.assigneeId,
    `提交成果并完成了「${task.title}」`,
  );
  const before = project.sceneStage;
  const after = progressOf(
    next.tasks.filter((t) => t.projectId === project.id),
    project.sceneTemplate,
  );
  project.sceneStage = Math.max(before, after.stage);
  const pet = next.companions![task.assigneeId];
  if (pet && !pet.completedTaskIds.includes(task.id))
    pet.completedTaskIds.push(task.id);
  const city = next.personalScenes![task.assigneeId];
  if (city) {
    city.stage = Math.max(
      city.stage,
      personalProgress(next, task.assigneeId).stage,
    );
    city.completionSerial += 1;
  }
  if (project.sceneTemplate === "pond") {
    for (const id of advanceIsland(project, next.tasks, task.assigneeId)) {
      const module = MODULES.find((m) => m.id === id)!;
      const index = NODES.indexOf(project.islandConstruction!.built[id]);
      activity(
        next,
        project.id,
        task.assigneeId,
        `一起解锁了：${module.name} · ${module.stages[index]}`,
      );
    }
  } else if (project.sceneTemplate === "dollhouse") {
    for (const id of advanceBoxHouse(project, next.tasks, task.assigneeId)) {
      const module = BOX_MODULES.find((m) => m.id === id)!;
      const index = BOX_NODES.indexOf(
        project.boxHouseConstruction!.built[id] as (typeof BOX_NODES)[number],
      );
      activity(
        next,
        project.id,
        task.assigneeId,
        `一起解锁了：${module.name} · ${module.stages[index]}`,
      );
    }
  } else if (project.sceneTemplate === "treehouse") {
    for (const id of advanceCabin(project, next.tasks, task.assigneeId)) {
      const index = CABIN_NODES.indexOf(
        project.cabinConstruction!.built[id] as (typeof CABIN_NODES)[number],
      );
      activity(
        next,
        project.id,
        task.assigneeId,
        `一起解锁了：${CABIN_COPY[id].name} · ${CABIN_COPY[id].states[index]}`,
      );
    }
  } else if (after.stage > before) {
    activity(
      next,
      project.id,
      task.assigneeId,
      `一起解锁了：${sceneConfig[project.sceneTemplate || "treehouse"].stages[after.stage]}`,
    );
  }
}
export function useWorkspace() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => data,
  );
}
export const workspaceService = {
  getSnapshot: () => structuredClone(data),
  getLoadWarning: () => loadWarning,
  saveForestRecords(records: ForestMemory[]) {
    const before = data.forestMemories?.lin ?? [];
    if (
      records.length !== before.length ||
      records.some(
        (r, i) =>
          r.id !== before[i].id || ![1, 2, 3, 4, 5].includes(r.impact ?? 3),
      )
    )
      throw Error("森林记录无效。");
    const next = structuredClone(data);
    next.forestMemories!.lin = before.map((r, i) => ({
      ...r,
      impact: records[i].impact ?? 3,
    }));
    commit(next);
  },
  saveTask(task: Task) {
    const next = structuredClone(data);
    if (!next.projects.some((p) => p.id === task.projectId))
      throw Error("请选择任务所属项目。");
    if (!next.members.some((m) => m.id === task.assigneeId))
      throw Error("请选择有效的负责人。");
    const project = next.projects.find((p) => p.id === task.projectId)!;
    if (
      !projectMembers(project, next.members).some(
        (m) => m.id === task.assigneeId,
      )
    )
      throw Error(
        project.sceneTemplate === "treehouse"
          ? "请选择枫眠谷的四位建设伙伴之一。"
          : "请选择方寸之间的三位建设伙伴之一。",
      );
    const idx = next.tasks.findIndex((t) => t.id === task.id);
    if (task.status === "done" && !task.deliverables.length)
      throw Error("请先提交成果，再完成任务。");
    const newlyDone =
      task.status === "done" && (idx < 0 || next.tasks[idx].status !== "done");
    if (idx < 0) {
      next.tasks.push(task);
      activity(
        next,
        task.projectId,
        task.assigneeId,
        `创建了「${task.title}」`,
      );
    } else next.tasks[idx] = task;
    if (newlyDone) finishTask(next, task);
    commit(next);
  },
  setStatus(id: string, status: Task["status"]) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    if (status === "done" && !t.deliverables.length)
      throw Error("完成任务需要先提交成果。");
    const newlyDone = status === "done" && t.status !== "done";
    t.status = status;
    if (newlyDone) finishTask(next, t);
    else
      activity(
        next,
        t.projectId,
        t.assigneeId,
        `${status === "in_progress" ? "开始了" : "更新了"}「${t.title}」`,
      );
    commit(next);
  },
  completeTask(id: string, deliverable: Deliverable) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    if (t.status === "done") throw Error("这项任务已经完成，请勿重复提交。");
    if (!deliverable.content.trim()) throw Error("成果内容不能为空。");
    if (
      deliverable.type === "link" &&
      !/^https?:\/\//i.test(deliverable.content)
    )
      throw Error("成果链接必须以 http 或 https 开头。");
    t.deliverables.push(deliverable);
    t.status = "done";
    finishTask(next, t);
    commit(next);
  },
  deleteTask(id: string) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    next.tasks = next.tasks.filter((t) => t.id !== id);
    activity(next, t.projectId, t.assigneeId, `删除了「${t.title}」`);
    commit(next);
  },
  addComment(id: string, text: string) {
    const next = structuredClone(data);
    next.tasks
      .find((t) => t.id === id)!
      .comments.push({ id: crypto.randomUUID(), text, author: "林小满" });
    commit(next);
  },
  createProject(project: Project) {
    const next = structuredClone(data);
    const created: Project = {
      ...project,
      sceneTemplate: project.sceneTemplate || "treehouse",
    };
    if (created.sceneTemplate === "pond")
      created.islandConstruction = createIslandConstruction(
        created,
        [],
        next.members,
      );
    if (created.sceneTemplate === "dollhouse")
      migrateBoxHouse(created, [], next.members);
    if (created.sceneTemplate === "treehouse")
      migrateCabin(created, [], next.members);
    next.projects.push(created);
    activity(next, project.id, "lin", `开启了新项目「${project.name}」`);
    commit(next);
  },
  createSceneDemo(template: SceneTemplate) {
    const id = `demo-${template}`;
    if (data.projects.some((p) => p.id === id)) return id;
    const next = structuredClone(data),
      seed = createSeed();
    const sampleTasks = seed.tasks.map((t) => ({
      ...t,
      id: `${id}-${t.id}`,
      projectId: id,
      deliverables: t.deliverables.map((d) => ({ ...d, id: `${id}-${d.id}` })),
    }));
    const created: Project = {
      ...seed.projects[0],
      id,
      name: `${sceneConfig[template].name} · 体验项目`,
      sceneTemplate: template,
      sceneStage: progressOf(sampleTasks, template).stage,
    };
    if (template === "pond")
      created.islandConstruction = createIslandConstruction(
        created,
        sampleTasks,
        next.members,
      );
    if (template === "dollhouse")
      migrateBoxHouse(created, sampleTasks, next.members);
    if (created.sceneTemplate === "treehouse")
      migrateCabin(created, sampleTasks, next.members);
    next.projects.push(created);
    next.tasks.push(...sampleTasks);
    next.rewardedTaskIds!.push(
      ...sampleTasks.filter(validCompletion).map((t) => t.id),
    );
    activity(next, id, "lin", `开启了${sceneConfig[template].name}体验项目`);
    commit(next);
    return id;
  },
  customize(projectId: string, memberId: string, color: string) {
    const next = structuredClone(data);
    if (
      !next.tasks.some(
        (t) =>
          t.projectId === projectId &&
          t.assigneeId === memberId &&
          t.status === "done" &&
          t.deliverables.length,
      )
    )
      throw Error("完成自己的任务并提交成果后，才能装饰专属场景部分。");
    next.projects.find((p) => p.id === projectId)!.colors[memberId] = color;
    activity(next, projectId, memberId, "为自己的场景构件换了新颜色");
    commit(next);
  },
  saveCompanion(
    memberId: string,
    changes: Pick<Companion, "name" | "color" | "accessory">,
  ) {
    if (memberId !== "lin") throw Error("只能编辑自己的精灵。");
    if (!changes.name.trim() || changes.name.trim().length > 16)
      throw Error("昵称需要 1 至 16 个字符。");
    if (!/^#[a-f0-9]{6}$/i.test(changes.color)) throw Error("请选择有效颜色。");
    const next = structuredClone(data);
    const pet = next.companions![memberId];
    if (!["hat", "ears", "halo"].includes(changes.accessory))
      throw Error("未知配件。");
    if (changes.accessory === "halo" && pet.completedTaskIds.length < 3)
      throw Error("完成并提交 3 项不同任务的成果后解锁光环。");
    Object.assign(pet, changes, { name: changes.name.trim() });
    commit(next);
  },
  petCompanion() {
    const next = structuredClone(data);
    next.companions!.lin.petted = true;
    commit(next);
  },
  exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "GridTogether-本地备份.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
