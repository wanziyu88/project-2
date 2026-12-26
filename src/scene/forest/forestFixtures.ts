import {
  appendMemory,
  type ForestMemory,
  type TaskMemoryInput,
  type TreeKind,
  type TerrainKind,
} from "./forestState";
import type { Impact } from "./forestPresentation";
const TASKS: [string, string, string, TreeKind, TerrainKind][] = [
  ["Maple Hollow", "Create a forest mood board", "02", "ancient", "moss"],
  ["Maple Hollow", "Map paths around the cabin", "04", "pine", "rock"],
  ["Maple Hollow", "Organize plant assets", "07", "fern", "wetland"],
  ["Maple Hollow", "Review interaction notes", "10", "birch", "meadow"],
  ["Pocket House", "Choose a color palette", "03", "broadleaf", "terrace"],
  ["Pocket House", "Sketch the furniture layout", "06", "fir", "rock"],
  ["Pocket House", "Organize sticker designs", "09", "sapling", "moss"],
  ["Pocket House", "Document component review", "13", "snag", "humus"],
  ["Palm Isle", "Collect island references", "05", "broadleaf", "wetland"],
  ["Palm Isle", "Document terrain observations", "08", "pine", "terrace"],
  ["Palm Isle", "List wildlife animations", "12", "fern", "moss"],
  ["Palm Isle", "Archive the project presentation", "16", "ancient", "meadow"],
];
export function demoTask(index: number): TaskMemoryInput {
  const [projectName, title, day] = TASKS[index % 12];
  return {
    taskId: `forest-demo-${index + 1}`,
    projectId: `forest-demo-project-${Math.floor((index % 12) / 4)}`,
    projectName,
    taskTitle: index < 12 ? title : `${title} · Record ${index + 1}`,
    ownerAtCompletion: "Xiaoman Lin",
    completedAt: `2026-10-${day}T02:00:00.000Z`,
    dateSource: "completed",
    source: "demo",
    outcome: `Demo deliverable for “${title}.” Available only in the standalone forest preview.`,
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
