import type { IslandConstruction, Member, Project, Task } from "@/types";
import {
  MODULES,
  NODES,
  allModules,
  type IslandNode,
  type IslandProgress,
  type ModuleId,
} from "@/scene/island/islandConfig";

export const FIFTH_MEMBER: Member = {
  id: "he",
  name: "苏禾",
  role: "内容策划",
  color: "#83b9ae",
  initial: "禾",
};
const preferred: Record<ModuleId, string> = {
  house: "lin",
  beach: "yu",
  water: "chen",
  palms: "an",
  details: "he",
};
export function validCompletion(task: Task) {
  return (
    task.status === "done" &&
    task.deliverables.some(
      (d) =>
        !!d.content.trim() &&
        (d.type !== "link" || /^https?:\/\//i.test(d.content)),
    )
  );
}
export function nodeForWeights(completed: number, total: number): IslandNode {
  if (!total) return 0;
  if (completed >= total) return 1;
  if (completed * 10 >= total * 6) return 0.6;
  if (completed * 10 >= total * 3) return 0.3;
  return 0;
}
export function memberIslandProgress(
  tasks: Task[],
  projectId: string,
  memberId: string,
) {
  const seen = new Set<string>();
  const mine = tasks.filter(
    (t) =>
      t.projectId === projectId &&
      t.assigneeId === memberId &&
      !seen.has(t.id) &&
      !!seen.add(t.id),
  );
  const total = mine.reduce((sum, t) => sum + t.weight, 0);
  const completed = mine
    .filter(validCompletion)
    .reduce((sum, t) => sum + t.weight, 0);
  const ratio = total ? completed / total : 0;
  // Avoid displaying 100% before the exact completion boundary.
  return {
    total,
    completed,
    percent: Math.floor(ratio * 100),
    node: nodeForWeights(completed, total),
  };
}
export function createIslandConstruction(
  project: Project,
  tasks: Task[],
  members: Member[],
): IslandConstruction {
  const owners = {} as Record<ModuleId, string>;
  const used = new Set<string>();
  // Reserve all still-valid saved assignments before filling missing modules.
  for (const { id } of MODULES) {
    const saved = project.islandConstruction?.owners?.[id];
    if (saved && members.some((m) => m.id === saved) && !used.has(saved)) {
      owners[id] = saved;
      used.add(saved);
    }
  }
  for (const { id } of MODULES) {
    if (owners[id]) continue;
    const choice =
      members.find((m) => m.id === preferred[id] && !used.has(m.id)) ||
      members.find((m) => !used.has(m.id));
    if (!choice) throw Error("Palm Isle requires five distinct teammates.");
    owners[id] = choice.id;
    used.add(choice.id);
  }
  const built = allModules(0);
  for (const { id } of MODULES) {
    const saved = project.islandConstruction?.built?.[id];
    built[id] =
      saved !== undefined && NODES.includes(saved)
        ? saved
        : memberIslandProgress(tasks, project.id, owners[id]).node;
  }
  return { owners, built };
}
export function hasValidIslandConstruction(
  project: Project,
  members: Member[],
) {
  const saved = project.islandConstruction;
  return (
    !!saved &&
    new Set(MODULES.map((m) => saved.owners?.[m.id])).size === 5 &&
    MODULES.every(
      (m) =>
        members.some((person) => person.id === saved.owners?.[m.id]) &&
        NODES.includes(saved.built?.[m.id]),
    )
  );
}
export function builtIslandProgress(project?: Project): IslandProgress {
  return project?.islandConstruction?.built || allModules(0);
}
export function advanceIsland(
  project: Project,
  tasks: Task[],
  memberId: string,
) {
  const construction = project.islandConstruction;
  if (!construction) return [];
  const advanced: ModuleId[] = [];
  for (const { id } of MODULES) {
    if (construction.owners[id] !== memberId) continue;
    const node = memberIslandProgress(tasks, project.id, memberId).node;
    if (node > construction.built[id]) {
      construction.built[id] = node;
      advanced.push(id);
    }
  }
  return advanced;
}
