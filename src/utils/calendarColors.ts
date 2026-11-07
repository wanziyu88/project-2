import type { Project } from "@/types";

export const calendarPalette = ["#E62897", "#72D0C0", "#6C77C8", "#D69A50", "#729A62", "#B67CA2"];
/** Assign once to project records, so sorting, renaming and filtering cannot change colors. */
export function assignCalendarColors(projects: Project[]) {
  const used = new Set(projects.map(p => p.calendarColor).filter(Boolean));
  for (const project of projects) {
    if (project.calendarColor) continue;
    project.calendarColor = calendarPalette.find(color => !used.has(color))
      ?? `hsl(${(used.size * 137.508) % 360} 42% 55%)`;
    used.add(project.calendarColor);
  }
}
export function calendarColor(projects: Project[], id: string) {
  return projects.find(p => p.id === id)?.calendarColor ?? "#7D8C89";
}
