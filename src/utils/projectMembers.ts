import type { Member, Project } from "@/types";
import { boxHouseMembers } from "./boxHouseProgress";
import { cabinMembers } from "./cabinProgress";
/** Project-specific membership; global identities and personal space stay intact. */
export function projectMembers(
  project: Project | undefined,
  members: Member[],
) {
  return project && (project.sceneTemplate || "treehouse") === "treehouse"
    ? cabinMembers(project, members)
    : boxHouseMembers(project, members);
}
