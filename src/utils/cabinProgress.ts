import type { CabinConstruction, Member, Project, Task } from "@/types";
import {
  CABIN_MODULES,
  CABIN_NODES,
  EMPTY_CABIN,
  type CabinModule,
} from "@/scene/cabin/cabinState";
import { memberIslandProgress } from "./islandProgress";
export const memberCabinProgress = memberIslandProgress;
const preferred: Record<CabinModule, string> = {
  forest: "lin",
  stairs: "yu",
  house: "chen",
  details: "an",
};
export function createCabinConstruction(
  project: Project,
  tasks: Task[],
  members: Member[],
): CabinConstruction {
  const owners = {} as Record<CabinModule, string>,
    used = new Set<string>();
  for (const id of CABIN_MODULES) {
    const saved = project.cabinConstruction?.owners?.[id];
    if (saved && members.some((m) => m.id === saved) && !used.has(saved)) {
      owners[id] = saved;
      used.add(saved);
    }
  }
  for (const id of CABIN_MODULES) {
    if (owners[id]) continue;
    const member =
      members.find((m) => m.id === preferred[id] && !used.has(m.id)) ||
      members.find((m) => !used.has(m.id));
    if (!member) throw Error("Maple Hollow requires four distinct teammates.");
    owners[id] = member.id;
    used.add(member.id);
  }
  const built = { ...EMPTY_CABIN };
  for (const id of CABIN_MODULES) {
    const saved = project.cabinConstruction?.built?.[id];
    built[id] = CABIN_NODES.includes(saved as (typeof CABIN_NODES)[number])
      ? saved!
      : memberCabinProgress(tasks, project.id, owners[id]).node;
  }
  return { owners, built };
}
export function hasValidCabinConstruction(project: Project, members: Member[]) {
  const saved = project.cabinConstruction;
  return (
    !!saved &&
    new Set(CABIN_MODULES.map((id) => saved.owners?.[id])).size === 4 &&
    CABIN_MODULES.every(
      (id) =>
        members.some((m) => m.id === saved.owners?.[id]) &&
        CABIN_NODES.includes(saved.built?.[id] as (typeof CABIN_NODES)[number]),
    )
  );
}
export function cabinMembers(project: Project | undefined, members: Member[]) {
  if (!project || (project.sceneTemplate || "treehouse") !== "treehouse")
    return members;
  const owners =
    project.cabinConstruction?.owners ||
    createCabinConstruction(project, [], members).owners;
  return CABIN_MODULES.map((id) =>
    members.find((m) => m.id === owners[id])!,
  ).filter(Boolean);
}
export function migrateCabin(
  project: Project,
  tasks: Task[],
  members: Member[],
) {
  const owners = createCabinConstruction(project, [], members).owners,
    allowed = new Set(Object.values(owners));
  for (const task of tasks)
    if (task.projectId === project.id && !allowed.has(task.assigneeId))
      task.assigneeId = owners.details;
  project.cabinConstruction = createCabinConstruction(
    {
      ...project,
      cabinConstruction: project.cabinConstruction
        ? { ...project.cabinConstruction, owners }
        : undefined,
    },
    tasks,
    members,
  );
  if (["林间树屋", "林间树屋 · 体验项目"].includes(project.name))
    project.name = project.name.replace("林间树屋", "枫眠谷");
}
export function builtCabinProgress(project?: Project) {
  return project?.cabinConstruction?.built || { ...EMPTY_CABIN };
}
export function advanceCabin(
  project: Project,
  tasks: Task[],
  memberId: string,
) {
  const construction = project.cabinConstruction,
    advanced: CabinModule[] = [];
  if (!construction) return advanced;
  for (const id of CABIN_MODULES)
    if (construction.owners[id] === memberId) {
      const node = memberCabinProgress(tasks, project.id, memberId).node;
      if (node > construction.built[id]) {
        construction.built[id] = node;
        advanced.push(id);
      }
    }
  return advanced;
}
