import type { Member } from "@/types";
export function Avatar({
  member,
  small = false,
}: {
  member: Member;
  small?: boolean;
}) {
  return (
    <span
      className={`avatar ${small ? "small" : ""}`}
      style={{ background: member.color + "30", color: member.color }}
      title={member.name}
    >
      {member.initial}
    </span>
  );
}
