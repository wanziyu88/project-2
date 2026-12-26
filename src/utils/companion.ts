import { presets, palette, companionColor, teamLooks } from "./companionConfig";
import type { Companion, Member, Workspace } from "@/types";
export function companionOf(data: Workspace, member: Member): Companion {
  const pet = (
    data.companions?.[member.id] ?? {
      name: member.id === "lin" ? "Minty" : `${member.name}'s companion`,
      color: presets[member.id]?.[1] ?? member.color,
      shape: presets[member.id]?.[0] ?? "round",
      accessory: "none",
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
  const teamLook = member.id !== "lin" && !pet.forestAppearanceSet ? teamLooks[member.id] : undefined;
  return { ...pet, color: companionColor(pet.color), ...teamLook, accessory: "none" };
}

export function forestCompanion(pet: Companion): Companion {
  return pet.forestAppearanceSet ? { ...pet, color: companionColor(pet.color), accessory: "none" } : { ...pet, shape: "round", color: palette[0][1], accessory: "none" };
}
