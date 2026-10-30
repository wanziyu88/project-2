import {
  appendMemory,
  type ForestMemory,
  type TaskMemoryInput,
  type TreeKind,
  type TerrainKind,
} from "./forestState";
import type { Impact } from "./forestPresentation";
const TASKS: [string, string, string, TreeKind, TerrainKind][] = [
  ["枫眠谷", "完成森林氛围板", "02", "ancient", "moss"],
  ["枫眠谷", "梳理木屋动线", "04", "pine", "rock"],
  ["枫眠谷", "整理植物素材库", "07", "fern", "wetland"],
  ["枫眠谷", "校对交互说明", "10", "birch", "meadow"],
  ["方寸之间", "确定箱屋配色", "03", "broadleaf", "terrace"],
  ["方寸之间", "绘制家具布局", "06", "fir", "rock"],
  ["方寸之间", "整理贴纸图案", "09", "sapling", "moss"],
  ["方寸之间", "记录组件验收结果", "13", "snag", "humus"],
  ["椰风屿", "整理海岛参考", "05", "broadleaf", "wetland"],
  ["椰风屿", "完成地形观察记录", "08", "pine", "terrace"],
  ["椰风屿", "梳理生物动效清单", "12", "fern", "moss"],
  ["椰风屿", "归档项目展示内容", "16", "ancient", "meadow"],
];
export function demoTask(index: number): TaskMemoryInput {
  const [projectName, title, day] = TASKS[index % 12];
  return {
    taskId: `forest-demo-${index + 1}`,
    projectId: `forest-demo-project-${Math.floor((index % 12) / 4)}`,
    projectName,
    taskTitle: index < 12 ? title : `${title} · 记录 ${index + 1}`,
    ownerAtCompletion: "林小满",
    completedAt: `2026-10-${day}T02:00:00.000Z`,
    dateSource: "completed",
    source: "demo",
    outcome: `${title}已完成，相关素材与结果已整理归档。此内容为独立森林预览的演示成果，不写入主网页。`,
  };
}
let cached: ForestMemory[] | null = null;
export function createForestFixtures(count = 12) {
  if (!cached) {
    cached = [];
    for (let i = 0; i < 12; i++)
      cached = appendMemory(cached, demoTask(i), {
        tree: TASKS[i][3],
        terrain: TASKS[i][4],
        variant: i % 2,
      });
    // Two high accents separated by a low, open foreground. Existing saved layouts never use this reset.
    const layout: number[][] = [];
    for (let row = 0; row < 3; row++) {
      let x = -3;
      for (let col = 0; col < 4; col++) {
        const r = cached[row * 4 + col];
        layout.push([x, (row - 1) * 2]);
        x += r.plot.w;
      }
    }
    [layout[0],layout[8]]=[layout[8],layout[0]];
    const levels: Impact[] = [5, 4, 3, 2, 3, 5, 1, 2, 3, 4, 1, 2];
    cached = cached.map((r, i) => ({
      ...r,
      impact: levels[i],
      plot: { ...r.plot, x: layout[i][0], z: layout[i][1] },
    }));
  }
  let result = cached.slice(0, Math.min(12, count));
  for (let i = 12; i < count; i++) result = appendMemory(result, demoTask(i));
  return result;
}
