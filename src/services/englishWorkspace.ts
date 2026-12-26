import type { Deliverable, Workspace } from "@/types";
import { demoEnglish } from "./demoEnglish";

const demoMembers: Record<string, readonly [name: string, role: string, englishName: string, englishRole: string]> = {
  lin: ["林小满", "产品设计", "Xiaoman Lin", "Product Design"],
  yu: ["余可", "视觉设计", "Ke Yu", "Visual Design"],
  chen: ["陈一", "前端开发", "Yi Chen", "Front-end Development"],
  an: ["安然", "用户研究", "Ran An", "User Research"],
  he: ["苏禾", "内容策划", "He Su", "Content Strategy"],
};

const oldOutcome = "已完成。示例成果：团队已讨论并确认本阶段方向，下一阶段按项目计划推进。";
export const demoOutcomeSuffix = " was marked complete in the demo.";
const demoReview = "沿用原完成状态，交付成果待核验。";

function taskCopy(text: string) {
  const numbered = /^(完成建设验收|推进建设细节) (\d+)$/.exec(text);
  return numbered
    ? numbered[1] === "完成建设验收" ? `Review build milestone ${numbered[2]}` : `Refine scene detail ${numbered[2]}`
    : demoEnglish(text);
}

function descriptionCopy(text: string) {
  const category = /^任务分类 · ([^\n]+)(?:\n(沿用原完成状态，交付成果待核验。))?$/.exec(text);
  if (!category) return demoEnglish(text);
  return `Category: ${demoEnglish(category[1])}${category[2] ? "\n" + demoEnglish(demoReview) : ""}`;
}

function outcomeCopy(text: string) {
  if (text.endsWith(oldOutcome)) return taskCopy(text.slice(0, -oldOutcome.length)) + demoOutcomeSuffix;
  const demo = /^预设成果记录：(.+?)。沿用原完成状态，交付成果待核验。$/.exec(text);
  return demo ? `Demo deliverable: ${taskCopy(demo[1])}. Deliverable review pending.` : demoEnglish(text);
}

function deliverableCopy(deliverable: Deliverable) {
  if (!/(?:^|-)seed-(?:\d+|he)(?:-\d+)?$|^(?:calendar-demo-|archive-task-).+-result$/.test(deliverable.id))
    return deliverable;
  return {
    ...deliverable,
    name: demoEnglish(deliverable.name),
    content: deliverable.type === "text" ? outcomeCopy(deliverable.content) : deliverable.content,
  };
}

function historyCopy(text: string) {
  return text.split("\n").map(line => {
    const result = /^([^：:]+)(?:：|: )(.+)$/.exec(line);
    if (!result) return line;
    const name = demoEnglish(result[1]);
    return name === result[1] ? line : `${name}: ${outcomeCopy(result[2])}`;
  }).join("\n");
}

const activityVerbs: Record<string, string> = {
  "创建任务": "Created task",
  "开始任务": "Started task",
  "更新任务": "Updated task",
  "提交成果并完成": "Submitted and completed",
  "确认完成": "Marked complete",
  "删除任务": "Deleted task",
  "创建项目": "Created project",
  "创建体验项目": "Created demo project",
  "提交了": "Submitted work for",
  "开始了": "Started",
  "完成了": "Completed",
};

function activityCopy(text: string, demoProject: boolean) {
  const action = /^([^「]+)「(.+)」(?:的成果|，树屋又长大了一点)?$/.exec(text);
  if (action && Object.hasOwn(activityVerbs, action[1])) {
    return `${activityVerbs[action[1]]} “${demoProject ? taskCopy(action[2]) : action[2]}”`;
  }
  const stage = /^(?:解锁阶段|一起解锁) · (.+)$/.exec(text);
  if (stage) return "Stage unlocked · " + stage[1].split(" · ").map(demoEnglish).join(" · ");
  return text
    .replace(/^接受邀请并加入团队$/, "Accepted invitation and joined the team")
    .replace(/^更新场景部件颜色$/, "Updated scene color");
}

export function englishWorkspace(data: Workspace): Workspace {
  const demoIds = new Set(data.projects.filter(project => !project.membership &&
    /^(?:sprout|demo-(?:treehouse|dollhouse|pond)(?:-\d+)?|archive-demo-\d+)$/.test(project.id)).map(project => project.id));
  const isDemoTask = (id: string, projectId: string) => demoIds.has(projectId) &&
    /^(?:(?:demo-(?:treehouse|dollhouse|pond)(?:-\d+)?-)?task-(?:[0-7]|he)(?:-\d+)?|archive-task-\d+|calendar-demo-|preset-delivery-)/.test(id);
  const members = data.members.map(member => {
    const sample = demoMembers[member.id];
    if (!sample) return member;
    const [name, role, englishName, englishRole] = sample;
    const isStockName = member.name === name;
    return {
      ...member,
      name: isStockName ? englishName : member.name,
      initial: isStockName ? englishName[0] : member.initial,
      role: member.role === role ? englishRole : member.role,
    };
  });
  const companions = Object.fromEntries(Object.entries(data.companions ?? {}).map(([id, companion]) => {
    const name = data.members.find(member => member.id === id)?.name;
    const displayName = members.find(member => member.id === id)?.name;
    const defaultName = id === "lin" && companion.name === "小薄荷" ? "Minty"
      : name && (companion.name === `${name}的精灵` || companion.name === `${name}'s companion`)
        ? `${displayName}'s companion` : companion.name;
    return [id, { ...companion, name: defaultName }];
  }));
  const forestMemories = Object.fromEntries(Object.entries(data.forestMemories ?? {}).map(([id, records]) =>
    [id, records.map(record => isDemoTask(record.taskId, record.projectId) ? {
      ...record,
      projectName: demoEnglish(record.projectName),
      taskTitle: taskCopy(record.taskTitle),
      ownerAtCompletion: record.ownerAtCompletion === demoMembers[id]?.[0] ? demoMembers[id][2] : record.ownerAtCompletion,
      outcome: historyCopy(record.outcome),
    } : record)]));
  const petThreads = Object.fromEntries(Object.entries(data.petThreads ?? {}).map(([key, thread]) =>
    [key, { ...thread, messages: thread.messages.map(message =>
      message.id === "hello" || message.id === "reply" ? { ...message, text: demoEnglish(message.text) } : message) }]));
  return {
    ...data,
    members,
    companions,
    forestMemories,
    petThreads,
    projects: data.projects.map(project => demoIds.has(project.id) ? {
      ...project,
      name: demoEnglish(project.name),
      teamName: demoEnglish(project.teamName),
      description: demoEnglish(project.description),
    } : project),
    tasks: data.tasks.map(task => isDemoTask(task.id, task.projectId) ? {
      ...task,
      title: taskCopy(task.title),
      description: descriptionCopy(task.description),
      deliverables: task.deliverables.map(deliverableCopy),
    } : task),
    activities: data.activities.map(activity => ({ ...activity, text: activityCopy(activity.text, demoIds.has(activity.projectId)) })),
  };
}
