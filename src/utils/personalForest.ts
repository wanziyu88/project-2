import type { Workspace } from "@/types";
import { appendMemory } from "@/scene/forest/forestState";
import { validCompletion } from "./islandProgress";

/** Capture the first valid completion once; later edits and transfers keep its historical plot. */
export function syncPersonalForest(data: Workspace) {
  data.forestMemories ??= {};
  const captured = new Set(
    Object.values(data.forestMemories)
      .flat()
      .map((r) => r.taskId),
  );
  for (const task of data.tasks) {
    if (captured.has(task.id) || !validCompletion(task)) continue;
    const project = data.projects.find((p) => p.id === task.projectId),
      owner = data.members.find((m) => m.id === task.assigneeId);
    if (!project || !owner) continue;
    const date =
      task.completedAt ??
      task.deliverables
        .map((d) => d.createdAt)
        .filter((d) => Number.isFinite(Date.parse(d)))
        .sort()
        .at(-1) ??
      null;
    const records = appendMemory(data.forestMemories[owner.id] ?? [], {
      taskId: task.id,
      projectId: project.id,
      projectName: project.name,
      taskTitle: task.title,
      ownerAtCompletion: owner.name,
      completedAt: date,
      dateSource: task.completedAt
        ? "completed"
        : date
          ? "deliverable"
          : "unknown",
      source: "task",
      outcome: task.deliverables
        .map((d) => `${d.name}: ${d.content}`)
        .join("\n"),
    });
    data.forestMemories[owner.id] = records;
    captured.add(task.id);
  }
  return data;
}
