import type { Workspace, Task } from "@/types";
import { FIFTH_MEMBER } from "@/utils/islandProgress";
export const demoDate = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export function createSeed(): Workspace {
  const titles = [
    "梳理用户旅程与核心痛点",
    "完成首页高保真设计",
    "设计我们的视觉识别",
    "搭建交互原型",
    "整理用户访谈洞察",
    "明确产品核心功能",
    "完成竞品调研",
    "制定项目计划",
  ];
  const weights = [2, 3, 2, 1, 3, 2, 2, 1] as const;
  const owners = ["lin", "lin", "yu", "chen", "yu", "lin", "an", "chen"];
  const tasks: Task[] = titles.map((title, i) => ({
    id: `task-${i}`,
    projectId: "sprout",
    title,
    description: [
      "把调研发现转化为清晰的用户旅程，标记关键触点和机会点。",
      "用清晰、温暖的视觉语言，让团队协作更有参与感。",
    ][i % 2],
    assigneeId: owners[i],
    status: i > 3 ? "done" : i < 2 ? "in_progress" : "todo",
    weight: weights[i],
    priority: i === 0 ? "high" : i < 4 ? "medium" : "low",
    deadline: demoDate(i < 4 ? i + 1 : -i + 2),
    deliverables:
      i > 3
        ? [
            {
              id: `seed-${i}`,
              name: "阶段成果记录",
              type: "text",
              content: `${title}已完成。示例成果：团队已讨论并确认本阶段方向，下一阶段按项目计划推进。`,
              createdAt: new Date(Date.now() - i * 3600000).toISOString(),
            },
          ]
        : [],
    comments: [],
  }));
  tasks.push({
    id: "task-he",
    projectId: "sprout",
    title: "整理项目内容与展示文案",
    description: "整理团队成果，为最终展示准备清晰的内容说明。",
    assigneeId: "he",
    status: "done",
    weight: 2,
    priority: "medium",
    deadline: demoDate(2),
    comments: [],
    deliverables: [
      {
        id: "seed-he",
        name: "内容整理记录",
        type: "text",
        content: "已整理项目展示结构与阶段文案。",
        createdAt: new Date().toISOString(),
      },
    ],
  });
  return {
    version: 1,
    projects: [
      {
        id: "sprout",
        name: "让灵感落地 · 创意协作平台",
        description: "让每一份小小的努力，都成为我们共同的作品。",
        deadline: demoDate(14),
        teamName: "灵感发芽小队",
        colors: {},
        sceneStage: 3,
      },
    ],
    tasks,
    members: [
      {
        id: "lin",
        name: "林小满",
        role: "产品设计",
        color: "#7fa779",
        initial: "满",
      },
      {
        id: "yu",
        name: "余可",
        role: "视觉设计",
        color: "#dda778",
        initial: "可",
      },
      {
        id: "chen",
        name: "陈一",
        role: "前端开发",
        color: "#97a9d3",
        initial: "一",
      },
      {
        id: "an",
        name: "安然",
        role: "用户研究",
        color: "#c5a0bf",
        initial: "然",
      },
      FIFTH_MEMBER,
    ],
    activities: [
      {
        id: "a1",
        projectId: "sprout",
        memberId: "yu",
        text: "提交了「整理用户访谈洞察」的成果",
        createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
      },
      {
        id: "a2",
        projectId: "sprout",
        memberId: "lin",
        text: "开始了「完成首页高保真设计」",
        createdAt: new Date(Date.now() - 60 * 60000).toISOString(),
      },
      {
        id: "a3",
        projectId: "sprout",
        memberId: "an",
        text: "完成了「完成竞品调研」，树屋又长大了一点",
        createdAt: new Date(Date.now() - 140 * 60000).toISOString(),
      },
    ],
  };
}
