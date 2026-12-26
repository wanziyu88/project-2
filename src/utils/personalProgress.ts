import type { Workspace } from "@/types";
import { progressOf } from "./progress";

export const CURRENT_USER_ID = "lin";
export const cityStages = [
  "Site Preparation",
  "Roads",
  "Foundations",
  "Neighborhoods",
  "Public Amenities",
  "Skyline",
  "Landscaping",
  "City Complete",
];

export function personalTasks(
  data: Pick<Workspace, "tasks" | "projects">,
  memberId = CURRENT_USER_ID,
) {
  const projects = new Set(data.projects.filter(p=>!p.archived).map((p) => p.id));
  const seen = new Set<string>();
  return data.tasks.filter((t) => {
    if (
      t.assigneeId !== memberId ||
      !projects.has(t.projectId) ||
      seen.has(t.id)
    )
      return false;
    seen.add(t.id);
    return true;
  });
}

export function personalProgress(
  data: Pick<Workspace, "tasks" | "projects">,
  memberId = CURRENT_USER_ID,
) {
  return progressOf(personalTasks(data, memberId));
}
