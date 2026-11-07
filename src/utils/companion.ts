import { presets } from "./companionConfig";
import type { Companion, Member, Workspace } from "@/types";
export function companionOf(data: Workspace, member: Member): Companion {
  return (
    data.companions?.[member.id] ?? {
      name: member.id === "lin" ? "小薄荷" : `${member.name}的精灵`,
      color: presets[member.id]?.[1] ?? member.color,
      shape: presets[member.id]?.[0] ?? "round",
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

export function forestCompanion(pet: Companion): Companion {
  return pet.forestAppearanceSet ? pet : { ...pet, shape: "jelly", color: "#ed62b5", accessory: "none" };
}
