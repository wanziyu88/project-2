import type { Project, Task } from "@/types";
import { validCompletion } from "./islandProgress";

export function sceneTaskProgress(tasks: Task[]) {
  const unique = [...new Map(tasks.map((task) => [task.id, task])).values()];
  const total = unique.length;
  const completed = unique.filter(validCompletion).length;
  const ratio = total ? completed / total : 0;
  return { total, completed, ratio, percent: Math.round(ratio * 100) };
}

export function sceneModuleProgress(
  project: Project | undefined,
  tasks: Task[],
) {
  const owners =
    project?.sceneTemplate === "pond"
      ? project.islandConstruction?.owners
      : project?.sceneTemplate === "dollhouse"
        ? project.boxHouseConstruction?.owners
        : project?.cabinConstruction?.owners;
  return Object.fromEntries(
    Object.entries(owners ?? {}).map(([id, owner]) => [
      id,
      sceneTaskProgress(
        tasks.filter(
          (task) => task.projectId === project?.id && task.assigneeId === owner,
        ),
      ).ratio,
    ]),
  );
}
