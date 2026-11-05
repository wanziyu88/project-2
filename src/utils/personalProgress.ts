import type { Workspace } from "@/types";
import { progressOf } from "./progress";

export const CURRENT_USER_ID = "lin";
export const cityStages = [
  "场地准备",
  "道路铺设",
  "基础施工",
  "街区成形",
  "公共配套",
  "城市天际线",
  "景观完善",
  "城市完工",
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
