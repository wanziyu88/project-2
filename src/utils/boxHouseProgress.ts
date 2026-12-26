import type { BoxHouseConstruction, Member, Project, Task } from "@/types";
import {
  allModules,
  MODULES,
  NODES,
  type ModuleId,
} from "@/scene/boxhouse/boxHouseConfig";
import { memberIslandProgress } from "./islandProgress";

// Same weighted, valid-deliverable thresholds as the island, scoped to this project.
export const memberBoxHouseProgress = memberIslandProgress;
const preferred: Record<ModuleId, string> = {
  shell: "lin",
  furniture: "yu",
  details: "chen",
};
export function createBoxHouseConstruction(
  project: Project,
  tasks: Task[],
  members: Member[],
): BoxHouseConstruction {
  const owners = {} as Record<ModuleId, string>;
  const used = new Set<string>();
  for (const { id } of MODULES) {
    const saved = project.boxHouseConstruction?.owners?.[id];
    if (saved && members.some((m) => m.id === saved) && !used.has(saved)) {
      owners[id] = saved;
      used.add(saved);
    }
  }
  for (const { id } of MODULES) {
    if (owners[id]) continue;
    const member =
      members.find((m) => m.id === preferred[id] && !used.has(m.id)) ||
      members.find((m) => !used.has(m.id));
    if (!member) throw Error("Pocket House requires three distinct teammates.");
    owners[id] = member.id;
    used.add(member.id);
  }
  const built = allModules(0);
  for (const { id } of MODULES) {
    const saved = project.boxHouseConstruction?.built?.[id];
    built[id] = NODES.includes(saved as (typeof NODES)[number])
      ? saved!
      : memberBoxHouseProgress(tasks, project.id, owners[id]).node;
  }
  return { owners, built };
}
export function hasValidBoxHouseConstruction(
  project: Project,
  members: Member[],
) {
  const saved = project.boxHouseConstruction;
  return (
    !!saved &&
    new Set(MODULES.map((m) => saved.owners?.[m.id])).size === 3 &&
    MODULES.every(
      (m) =>
        members.some((p) => p.id === saved.owners?.[m.id]) &&
        NODES.includes(saved.built?.[m.id] as (typeof NODES)[number]),
    )
  );
}
export function boxHouseMembers(
  project: Project | undefined,
  members: Member[],
) {
  if (project?.sceneTemplate !== "dollhouse") return members;
  const owners =
    project.boxHouseConstruction?.owners ||
    createBoxHouseConstruction(project, [], members).owners;
  return MODULES.map((m) => members.find((p) => p.id === owners[m.id])!).filter(
    Boolean,
  );
}
export function migrateBoxHouse(
  project: Project,
  tasks: Task[],
  members: Member[],
) {
  // Preserve task ids, all deliverables and original activity authors; rehome only ownership.
  const owners = createBoxHouseConstruction(project, [], members).owners;
  const allowed = new Set(Object.values(owners));
  for (const task of tasks)
    if (task.projectId === project.id && !allowed.has(task.assigneeId))
      task.assigneeId = owners.details;
  project.boxHouseConstruction = createBoxHouseConstruction(
    {
      ...project,
      boxHouseConstruction: project.boxHouseConstruction
        ? { ...project.boxHouseConstruction, owners }
        : undefined,
    },
    tasks,
    members,
  );
  if (project.name === "玩偶之家 · 体验项目" || project.name === "玩偶之家")
    project.name = project.name.replace("玩偶之家", "方寸之间");
}
export function builtBoxHouseProgress(project?: Project) {
  return project?.boxHouseConstruction?.built || allModules(0);
}
export function advanceBoxHouse(
  project: Project,
  tasks: Task[],
  memberId: string,
) {
  const construction = project.boxHouseConstruction;
  if (!construction) return [];
  const advanced: ModuleId[] = [];
  for (const { id } of MODULES)
    if (construction.owners[id] === memberId) {
      const node = memberBoxHouseProgress(tasks, project.id, memberId).node;
      if (node > construction.built[id]) {
        construction.built[id] = node;
        advanced.push(id);
      }
    }
  return advanced;
}
