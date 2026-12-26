import type { Task, SceneTemplate } from "@/types";
import { sceneConfig } from "@/scene/sceneConfig";
import { validCompletion } from "./islandProgress";
export const stages = [
  "Site Planning",
  "Materials",
  "Treehouse Frame",
  "Decking",
  "Exterior",
  "Furnishings",
  "Woodland Details",
  "Treehouse Complete",
];
export function progressOf(
  tasks: Task[],
  template: SceneTemplate = "treehouse",
) {
  const seen = new Set<string>();
  tasks = tasks.filter((t) => !seen.has(t.id) && !!seen.add(t.id));
  const total = tasks.reduce((n, t) => n + t.weight, 0);
  const completed = tasks
    .filter(validCompletion)
    .reduce((n, t) => n + t.weight, 0);
  const ratio = total ? completed / total : 0;
  return {
    percent: Math.round(ratio * 100),
    stage: Math.floor(ratio * (sceneConfig[template].stages.length - 1)),
    completed,
    total,
  };
}
export function daysUntil(date: string) {
  const today = new Date();
  const [year, month, day] = date.split("-").map(Number);
  return Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86400000,
  );
}
export function relativeTime(date: string) {
  const min = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 60000),
  );
  return min < 1
    ? "Just now"
    : min < 60
      ? `${min} min ago`
      : min < 1440
        ? `${Math.floor(min / 60)} hr ago`
        : `${Math.floor(min / 1440)} d ago`;
}
