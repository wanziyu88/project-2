import { useSyncExternalStore } from "react";
import type { Workspace, Task, Deliverable, Project } from "@/types";
import { createSeed } from "./seed";
import { progressOf, stages } from "@/utils/progress";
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
        for (const project of value.projects) {
          project.sceneStage ??= progressOf(
            value.tasks.filter((t: Task) => t.projectId === project.id),
          ).stage;
        }
        return value;
      }
      throw Error("invalid");
    }
  } catch {
    loadWarning = "上次的本地数据无法读取，已载入示例。新的操作会重新保存。";
  }
  return createSeed();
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
    );
    project.sceneStage = Math.max(before, after.stage);
    if (after.stage > before)
      activity(
        next,
        t.projectId,
        t.assigneeId,
        `一起解锁了：${stages[after.stage]}`,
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
    next.projects.push(project);
    activity(next, project.id, "lin", `开启了新项目「${project.name}」`);
    commit(next);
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
    activity(next, projectId, memberId, "为自己的树屋构件换了新颜色");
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
