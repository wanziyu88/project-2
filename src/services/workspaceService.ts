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
        const migration = !value.personalScenes || value.schemaRevision < 3;
        if (migration) {
          try {
            localStorage.setItem("gridtogether-before-personal-city", raw);
          } catch {
            loadWarning =
              "旧数据已载入，但无法另存迁移备份。请先导出本地数据。";
          }
        }
        const normalized = normalize(value);
        if (migration) {
          try {
            localStorage.setItem(KEY, JSON.stringify(normalized));
          } catch {
            loadWarning =
              "原有数据已载入，个人城市暂未保存。请释放浏览器空间后重试。";
          }
        }
        return normalized;
      }
      throw Error("invalid");
    }
  } catch {
    loadWarning = "上次的本地数据无法读取，已载入示例。新的操作会重新保存。";
  }
  return normalize(createSeed());
}
function normalize(value: Workspace) {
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
  value.schemaRevision = 3;
  return value;
}
let data = load();
function commit(next: Workspace) {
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
  saveTask(task: Task) {
    const next = structuredClone(data);
    if (!next.projects.some((p) => p.id === task.projectId))
      throw Error("请选择任务所属项目。");
    const idx = next.tasks.findIndex((t) => t.id === task.id);
    if (task.status === "done" && !task.deliverables.length)
      throw Error("请先提交成果，再完成任务。");
    if (idx < 0) {
      next.tasks.push(task);
      activity(
        next,
        task.projectId,
        task.assigneeId,
        `创建了「${task.title}」`,
      );
    } else next.tasks[idx] = task;
    commit(next);
  },
  setStatus(id: string, status: Task["status"]) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    if (status === "done" && !t.deliverables.length)
      throw Error("完成任务需要先提交成果。");
    t.status = status;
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
    const project = next.projects.find((p) => p.id === t.projectId)!;
    const before = project.sceneStage;
    t.deliverables.push(deliverable);
    t.status = "done";
    activity(next, t.projectId, t.assigneeId, `提交成果并完成了「${t.title}」`);
    const after = progressOf(
      next.tasks.filter((x) => x.projectId === t.projectId),
      project.sceneTemplate,
    );
    const pet = next.companions![t.assigneeId];
    if (pet && !pet.completedTaskIds.includes(t.id))
      pet.completedTaskIds.push(t.id);
    project.sceneStage = Math.max(before, after.stage);
    const city = next.personalScenes![t.assigneeId];
    if (city) {
      city.stage = Math.max(
        city.stage,
        personalProgress(next, t.assigneeId).stage,
      );
      city.completionSerial += 1;
    }
    if (after.stage > before)
      activity(
        next,
        t.projectId,
        t.assigneeId,
        `一起解锁了：${sceneConfig[project.sceneTemplate || "treehouse"].stages[after.stage]}`,
      );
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
    next.projects.push({
      ...project,
      sceneTemplate: project.sceneTemplate || "treehouse",
    });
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
    next.projects.push({
      ...seed.projects[0],
      id,
      name: `${sceneConfig[template].name} · 体验项目`,
      sceneTemplate: template,
      sceneStage: progressOf(sampleTasks, template).stage,
    });
    next.tasks.push(...sampleTasks);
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
