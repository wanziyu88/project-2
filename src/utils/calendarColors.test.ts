import { describe, it, expect } from "vitest";
import { assignCalendarColors, calendarColor } from "./calendarColors";
import type { Project } from "@/types";
describe("calendar project identity", () => {
  it("preserves colors after serialization, rename, reorder and adding a project", () => {
    const projects = ["a", "b", "c"].map(id => ({id, name:id})) as Project[];
    assignCalendarColors(projects);
    expect(projects.map(p => p.calendarColor)).toEqual(["#E62897", "#72D0C0", "#6C77C8"]);
    const reloaded = JSON.parse(JSON.stringify(projects)).reverse() as Project[];
    reloaded[0].name = "renamed";
    reloaded.unshift({id:"d"} as Project);
    assignCalendarColors(reloaded);
    expect(calendarColor(reloaded, "a")).toBe("#E62897");
    expect(calendarColor(reloaded, "c")).toBe("#6C77C8");
    expect(calendarColor(reloaded, "d")).toBe("#D69A50");
    expect(calendarColor(reloaded, "missing")).toBe("#7D8C89");
  });
});
