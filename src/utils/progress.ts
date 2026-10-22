import type { Task, SceneTemplate } from "@/types";
import { sceneConfig } from "@/scene/sceneConfig";
import { validCompletion } from "./islandProgress";
export const stages = [
  "发现一片空地",
  "准备建设木材",
  "搭起树屋框架",
  "铺设木板",
  "完成树屋外观",
  "布置温暖家具",
  "迎接森林伙伴",
  "我们的树屋完工啦",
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
    ? "刚刚"
    : min < 60
      ? `${min} 分钟前`
      : min < 1440
        ? `${Math.floor(min / 60)} 小时前`
        : `${Math.floor(min / 1440)} 天前`;
}
