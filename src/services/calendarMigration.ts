import type { Workspace } from "@/types";
import { createForestFixtures } from "@/scene/forest/forestFixtures";
import { syncPersonalForest } from "@/utils/personalForest";
import { validCompletion } from "@/utils/islandProgress";
import { demoProjectPlan } from "./demoProjectPlan";
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function migrateCalendar(w: Workspace) {
  if (w.calendarRevision === 2) return;
  const now = new Date(),
    monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  for (const p of w.projects) {
    const tasks = w.tasks.filter((t) => t.projectId === p.id);
    const plan = demoProjectPlan[p.sceneTemplate ?? "treehouse"];
    if (p.archived || p.membership || p.name !== plan.name) continue;
    for (const [i, task] of tasks.entries()) {
      if (task.scheduleStart || !task.deadline || !plan.tasks.some(([title]) => title === task.title)) continue;
      const day = new Date(monday);
      day.setDate(day.getDate() + (i % 7));
      task.scheduleStart = dateKey(day);
      task.scheduleEnd = dateKey(day);
    }
  }
  w.rewardedTaskIds = [
    ...new Set([
      ...(w.rewardedTaskIds || []),
      ...w.tasks.filter(validCompletion).map((t) => t.id),
    ]),
  ];
  syncPersonalForest(w);
  const needed = Math.max(0, 12 - (w.forestMemories?.lin?.length || 0)),
    names = ["校园导览更新", "社区共享花园", "城市微光展览", "旧物循环市集"],
    titles = [
      "完成导览信息层级",
      "交付标识图形方案",
      "整理植物观察档案",
      "完成公共花坛布局",
      "完成展签版式",
      "归档展览互动流程",
      "完成活动视觉物料",
      "提交摊位动线方案",
    ];
  for (let i = 0; i < needed; i++) {
    const projectId = `archive-demo-${Math.floor(i / 2)}`,
      id = `archive-task-${i}`;
    if (!w.projects.some((p) => p.id === projectId))
      w.projects.push({
        id: projectId,
        name: names[Math.floor(i / 2) % 4],
        archived: true,
        description: "已完成历史团队项目",
        teamName: "历史协作团队",
        deadline: "2026-10-01",
        sceneStage: 7,
        colors: {},
      });
    w.tasks.push({
      id,
      projectId,
      title: titles[i % 8],
      description: "历史成果",
      assigneeId: "lin",
      status: "done",
      weight: 1,
      priority: "medium",
      deadline: "2026-10-01",
      completedAt: "2026-10-01T02:00:00Z",
      deliverables: [
        {
          id: `${id}-result`,
          name: "历史成果",
          type: "text",
          content: "方案与交付材料已经完成归档。",
          createdAt: "2026-10-01T02:00:00Z",
        },
      ],
      comments: [],
    });
  }
  syncPersonalForest(w);
  const fixtures = createForestFixtures();
  const records = w.forestMemories?.lin || [];
  for (let i = 0; i < records.length; i++)
    if (records[i].taskId.startsWith("archive-task-")) {
      records[i].recipe = { ...fixtures[i % 12].recipe };
      records[i].impact = fixtures[i % 12].impact;
    }
  w.rewardedTaskIds = [
    ...new Set([
      ...(w.rewardedTaskIds || []),
      ...w.tasks.filter(validCompletion).map((t) => t.id),
    ]),
  ];
  w.calendarRevision = 2;
}
