import { useState } from "react";
import { ChartPolar, Clock, CheckCircle, FolderSimple } from "@phosphor-icons/react";
import type { Workspace } from "@/types";
import { readFocusHistory } from "@/utils/focusHistory";
import { CURRENT_USER_ID } from "@/utils/personalProgress";
import { validCompletion } from "@/utils/islandProgress";

type Metric = { label: string; score: number | null };
const categories = [
  { label: "Research", pattern: /调研|访谈|洞察|竞品|痛点|旅程|分析|问卷|观察|\b(?:research|interviews?|insights?|journey|survey|observations?)\b/i },
  { label: "Design", pattern: /高保真|视觉|标识|文案|设计|原型|版式|展示|白模|渲染|\b(?:design|visuals?|signage|copy|prototyp\w*|layout|render)\b/i },
  { label: "Implementation", pattern: /开发|搭建|实现|测试|验收|验证|安装|调试|修复|\b(?:implement\w*|build|develop\w*|test\w*|validat\w*|install|debug|fix)\b/i },
  { label: "Coordination", pattern: /计划|规划|协作|分工|流程|归档|排期|文档|整理|\b(?:plan\w*|collaborat\w*|assign\w*|workflow|handoff|schedul\w*|document\w*)\b/i },
];
const percent = (value: number, total: number) => total ? Math.round(value / total * 100) : null;

function Radar({ metrics }: { metrics: Metric[] }) {
  function point(index: number, value: number) {
    const angle = Math.PI * 2 * index / metrics.length - Math.PI / 2;
    const radius = 64 * value / 100;
    return [89 + Math.cos(angle) * radius, 89 + Math.sin(angle) * radius];
  }
  const known = metrics.flatMap(({ score }, index) => score === null ? [] : [point(index, score)]);
  return (
    <div className="account-radar">
      <svg viewBox="0 0 178 178" aria-hidden="true">
        {[25, 50, 75, 100].map(level => <polygon key={level}
          points={metrics.map((_, index) => point(index, level).join(",")).join(" ")}
          fill="none" stroke="#ccdfd9" />)}
        {metrics.map(({label}, index) => {
          const [x, y] = point(index, 100);
          return <line key={label} x1={89} y1={89} x2={x} y2={y} stroke="#ccdfd9" />;
        })}
        {known.length === metrics.length && <polygon points={known.map(p => p.join(",")).join(" ")}
          fill="#8ed3c46e" stroke="#008c7f" strokeWidth={2} />}
        {known.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={3} fill="#00786c" />)}
      </svg>
      <ul>
        {metrics.map(({ label, score }) => <li key={label}><span>{label}</span><strong>{score === null ? "No data" : `${score}%`}</strong></li>)}
      </ul>
    </div>
  );
}

export function PersonalWorkProfile({ data, active }: { data: Workspace; active: boolean }) {
  const [showReport, setShowReport] = useState(false);
  if (!active) return null;
  const uniqueTasks = [...new Map(data.tasks.map(task => [task.id, task])).values()];
  const mine = uniqueTasks.filter(task => task.assigneeId === CURRENT_USER_ID);
  const done = mine.filter(validCompletion);
  const myProjectIds = new Set(mine.map(task => task.projectId));
  for (const project of data.projects) {
    if (project.membership?.creatorId === CURRENT_USER_ID ||
      project.membership?.invitations.some(invite => invite.memberId === CURRENT_USER_ID && invite.acceptedAt))
      myProjectIds.add(project.id);
  }
  const completedProjects = data.projects.filter(project => {
    if (!myProjectIds.has(project.id)) return false;
    const tasks = uniqueTasks.filter(task => task.projectId === project.id);
    return tasks.length > 0 && tasks.every(validCompletion);
  });
  let totalFocusMs = 0;
  let focusCount = 0;
  try {
    const records = readFocusHistory();
    focusCount = records.length;
    totalFocusMs = records.reduce((sum, item) => sum + item.elapsedMs, 0);
  } catch { /* Browsers can block local storage. */ }
  const minutes = Math.floor(totalFocusMs / 60_000);
  const focusTime = minutes >= 60
    ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min`
    : totalFocusMs > 0 && minutes === 0
      ? `${Math.max(1, Math.floor(totalFocusMs / 1000))} sec`
      : `${minutes} min`;

  const satisfaction = (data.memberFeedback ?? []).filter(item => item.memberId === CURRENT_USER_ID && item.reviewerId !== CURRENT_USER_ID);
  const average = satisfaction.length
    ? satisfaction.reduce((sum, item) => sum + item.score, 0) / satisfaction.length : null;
  const dated = done.flatMap(task => {
    const submitted = task.completedAt || task.deliverables.map(item => item.createdAt).filter(Boolean).sort()[0];
    return task.deadline && submitted ? [{ deadline: task.deadline, submitted: new Date(submitted) }] : [];
  }).filter(item => Number.isFinite(item.submitted.getTime()));
  const metrics = [
    { label: "Task Completion", score: percent(done.length, mine.length) },
    { label: "On-Time Delivery", score: percent(dated.filter(({deadline,submitted}) =>
      submitted.toLocaleDateString("sv-SE") <= deadline).length, dated.length) },
    { label: "Schedule Coverage", score: percent(mine.filter(task => task.scheduleStart).length, mine.length) },
    { label: "Deliverable Coverage", score: percent(done.length, mine.filter(task => task.status === "done").length) },
    { label: "Peer Satisfaction", score: average === null ? null : Math.round(average * 20) },
  ];
  const classification = done.map(task => categories.find(category => category.pattern.test(task.title))
    ?? categories.find(category => category.pattern.test(task.description)));
  const areas = categories.map(category => ({
    label: category.label, count: classification.filter(item => item === category).length,
  })).filter(item => item.count).sort((a,b) => b.count - a.count);
  const leading = areas[0]?.label;
  const style = !leading ? "Still taking shape" : areas[1]?.count === areas[0].count
    ? `${leading} & ${areas[1].label}` : `${leading}-focused`;

  return (
    <section className="account-work-profile" aria-label="Personal work stats">
      <h3>Work Stats</h3>
      <dl className="account-stat-grid">
        <div><dt><Clock size={15} /> Focus Time</dt><dd>{focusTime}</dd></div>
        <div><dt><CheckCircle size={15} /> Completed Tasks</dt><dd>{done.length}</dd></div>
        <div><dt><FolderSimple size={15} /> Completed Projects</dt><dd>{completedProjects.length}</dd></div>
      </dl>
      <details>
        <summary><ChartPolar size={18} /> Work Profile</summary>
        <Radar metrics={metrics} />
        <p className="form-help">Projects count as complete once all their tasks are done. Metrics use this browser's task history.</p>
      </details>
      <section className="account-work-report">
        <h3>Work Style Report</h3>
        {!showReport ? <button type="button" className="secondary-button" onClick={() => setShowReport(true)}>Generate Report</button> : (
          <div className="account-report-body" aria-live="polite">
            <strong>{style}</strong>
            <p>{areas.length ? `Most of your completed work is in ${areas.slice(0, 2).map(item => `${item.label} (${item.count})`).join(" and ")}.` : "Complete more tasks to see your work style."}</p>
            <p>{done.length} tasks completed · {focusCount} focus sessions · {focusTime} total.{" "}{metrics[1].score !== null && `On-time delivery: ${metrics[1].score}%.`}</p>
            <p>{average === null ? "No peer ratings yet." : `Peer rating: ${average.toFixed(1)} / 5 · ${satisfaction.length} reviews`}</p>
            <small>Based on completed tasks and peer feedback.</small>
          </div>
        )}
      </section>
    </section>
  );
}
