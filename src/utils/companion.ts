import type { Companion, Member, Workspace } from "@/types";
export function companionOf(data: Workspace, member: Member): Companion {
  return (
    data.companions?.[member.id] ?? {
      name: member.id === "lin" ? "小薄荷" : `${member.name}的精灵`,
      color: member.id === "lin" ? "#4fd2c5" : member.color,
      accessory: "hat",
      petted: false,
      completedTaskIds: data.tasks
        .filter(
          (t) =>
            t.assigneeId === member.id &&
            t.status === "done" &&
            t.deliverables.length,
        )
        .map((t) => t.id),
    }
  );
}
