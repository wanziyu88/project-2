import type { Member, Project } from "@/types";
import { boxHouseMembers } from "./boxHouseProgress";
import { cabinMembers } from "./cabinProgress";
/** Project-specific membership; global identities and personal space stay intact. */
export function projectMembers(
  project: Project | undefined,
  members: Member[],
) {
  if (project?.membership) {
    const ids = new Set([
      project.membership.creatorId,
      ...project.membership.invitations
        .filter(invitation => invitation.acceptedAt)
        .map(invitation => invitation.memberId),
    ]);
    return members.filter(member => ids.has(member.id));
  }
  return project && (project.sceneTemplate || "treehouse") === "treehouse"
    ? cabinMembers(project, members)
    : boxHouseMembers(project, members);
}
