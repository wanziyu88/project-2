import type { Workspace, Task } from "@/types";
import { createForestFixtures } from "@/scene/forest/forestFixtures";
import { syncPersonalForest } from "@/utils/personalForest";
import { validCompletion } from "@/utils/islandProgress";
import { memberIslandProgress } from "@/utils/islandProgress";
import { projectMembers } from "@/utils/projectMembers";
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function migrateCalendar(w: Workspace) {
  if (w.calendarRevision === 2) return;
  const now = new Date(),
    monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  for (const p of w.projects) {
    const tasks = w.tasks.filter((t) => t.projectId === p.id);
    // Only recognizable original demo projects receive supplemental demo tasks.
    if (
      p.archived ||
      ![
        "让灵感落地 · 创意协作平台",
        "方寸之间 · 体验项目",
        "椰风屿 · 体验项目",
        "枫眠谷 · 体验项目",
      ].includes(p.name) ||
      !tasks.length ||
      !tasks.every((t) =>
        /^(task-(?:\d+|he)|demo-.*task-(?:\d+|he))$/.test(t.id),
      )
    )
      continue;
    const total = tasks.reduce((n, t) => n + t.weight, 0),
      done = tasks.filter(validCompletion).reduce((n, t) => n + t.weight, 0);
    const target =
      p.sceneTemplate === "pond"
        ? 75
        : p.sceneTemplate === "dollhouse"
          ? 65
          : 80;
    let denominator = Math.max(20, Math.ceil(total / 20) * 20);
    while (
      (denominator * target) / 100 < done ||
      denominator * (1 - target / 100) < total - done
    )
      denominator += 20;
    const doneExtra = Math.round((denominator * target) / 100) - done,
      pendingExtra = denominator - total - doneExtra;
    const members = projectMembers(p, w.members).filter((m) => m.id !== "lin");
    for (let i = 0; i < doneExtra + pendingExtra; i++) {
      const complete = i < doneExtra,
        id = `calendar-demo-${p.id}-${i}`,
        day = new Date(monday);
      day.setDate(day.getDate() + (i % 7));
      w.tasks.push({
        id,
        projectId: p.id,
        title: complete
          ? `完成建设验收 ${i + 1}`
          : `推进建设细节 ${i - doneExtra + 1}`,
        description: "团队建设演示待办",
        assigneeId: members[i % members.length].id,
        status: complete ? "done" : "todo",
        weight: 1,
        priority: "medium",
        deadline: dateKey(day),
        scheduleStart: dateKey(day),
        scheduleEnd: dateKey(day),
        completedAt: complete ? day.toISOString() : undefined,
        deliverables: complete
          ? [
              {
                id: `${id}-result`,
                name: "验收记录",
                type: "text",
                content: "建设细节已确认并归档。",
                createdAt: day.toISOString(),
              },
            ]
          : [],
        comments: [],
      });
    }
    for (const [i, t] of tasks.entries()) {
      const day = new Date(monday);
      day.setDate(day.getDate() + (i % 7));
      t.scheduleStart = dateKey(day);
      t.scheduleEnd = dateKey(day);
    }
    for (const c of [
      p.cabinConstruction,
      p.boxHouseConstruction,
      p.islandConstruction,
    ])
      if (c)
        for (const key of Object.keys(c.built))
          (c.built as Record<string, number>)[key] = memberIslandProgress(
            w.tasks,
            p.id,
            (c.owners as Record<string, string>)[key],
          ).node;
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
