import type { Workspace } from "@/types";
import { memberIslandProgress, validCompletion } from "./islandProgress";

/** The stored node is a cache of the owner's current valid task completion. */
export function syncConstruction(workspace: Workspace) {
  for (const project of workspace.projects) {
    if (project.archived) continue;
    const construction =
      project.sceneTemplate === "pond"
        ? project.islandConstruction
        : project.sceneTemplate === "dollhouse"
          ? project.boxHouseConstruction
          : project.cabinConstruction;
    if (!construction) continue;
    const built = construction.built as Record<string, number>;
    for (const [module, owner] of Object.entries(construction.owners))
      built[module] = memberIslandProgress(
        workspace.tasks,
        project.id,
        owner,
      ).node;
  }
  return workspace;
}

/** Repair only the generated demo's blocked primary module, without changing task completion. */
export function migrateConstruction(workspace: Workspace) {
  if (workspace.sceneProgressRevision !== 1) {
    for (const project of workspace.projects) {
      if (project.archived) continue;
      const tasks = workspace.tasks.filter((t) => t.projectId === project.id);
      if (
        !tasks.some((t) => t.id.startsWith(`calendar-demo-${project.id}-`)) ||
        !tasks.every((t) =>
          /^(task-(?:\d+|he)|demo-.*task-(?:\d+|he)|calendar-demo-.*)$/.test(
            t.id,
          ),
        )
      )
        continue;
      const construction =
        project.sceneTemplate === "pond"
          ? project.islandConstruction
          : project.sceneTemplate === "dollhouse"
            ? project.boxHouseConstruction
            : project.cabinConstruction;
      if (!construction) continue;
      const owners = Object.values(construction.owners);
      // Keep already completed tasks and forest history with their original authors.
      for (const task of tasks.filter(
        (t) => t.assigneeId === "lin" && !validCompletion(t),
      )) {
        const recipients = owners.filter((id) => id !== "lin");
        recipients.sort(
          (a, b) =>
            memberIslandProgress(workspace.tasks, project.id, b).percent -
            memberIslandProgress(workspace.tasks, project.id, a).percent,
        );
        if (recipients[0]) task.assigneeId = recipients[0];
      }
    }
    workspace.sceneProgressRevision = 1;
  }
  return syncConstruction(workspace);
}
