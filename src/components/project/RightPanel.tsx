import { boxHouseMembers } from "@/utils/boxHouseProgress";
import { ArrowRight, CheckCircle, Flag, Sparkle } from "@phosphor-icons/react";
import { Avatar } from "../Avatar";
import type { Workspace, Project, Task } from "@/types";
import { daysUntil, relativeTime } from "@/utils/progress";
import { useAppStore } from "@/store/useAppStore";
export function RightPanel({
  data,
  project,
  tasks,
}: {
  data: Workspace;
  project: Project;
  tasks: Task[];
}) {
  const ui = useAppStore();
  const members = boxHouseMembers(project, data.members);
  const activities = data.activities.filter((a) => a.projectId === project.id);
  const days = daysUntil(project.deadline);
  const hasDeadline = Number.isFinite(days);
  return (
    <aside className="right-panel">
      <section>
        <div className="rail-heading">
          <h2>一起建设的伙伴</h2>
          <span>{members.length} 人</span>
        </div>
        <p className="rail-subtitle">每个人，都是这个世界的一部分</p>
        <div className="member-list">
          {members.map((m) => {
            const active = tasks.find(
              (t) => t.assigneeId === m.id && t.status === "in_progress",
            );
            return (
              <button
                key={m.id}
                className="member-row"
                onClick={() => {
                  if (active) ui.openTask(active.id);
                  else ui.setView("members");
                }}
              >
                <Avatar member={m} />
                <div>
                  <strong>
                    {m.name}
                    {m.id === "lin" && <small>我</small>}
                  </strong>
                  <p>{active ? active.title : "暂时休息，灵感蓄力中"}</p>
                </div>
                <span className={`member-state ${active ? "working" : ""}`} />
              </button>
            );
          })}
        </div>
      </section>
      <section className="activity-section">
        <div className="rail-heading">
          <h2>团队的点点滴滴</h2>
          <Sparkle size={18} />
        </div>
        <div className="activity-feed">
          {activities.slice(0, 4).map((a) => {
            const member = data.members.find((m) => m.id === a.memberId)!;
            return (
              <div className="activity" key={a.id}>
                <Avatar member={member} small />
                <div>
                  <p>
                    <strong>{member.name}</strong> {a.text}
                  </p>
                  <time>{relativeTime(a.createdAt)}</time>
                </div>
              </div>
            );
          })}
          {!activities.length && (
            <p className="muted">我们的故事，从第一个任务开始。</p>
          )}
        </div>
      </section>
      <section className="milestone">
        <div className="rail-heading">
          <h2>
            <Flag size={17} />
            下一个里程碑
          </h2>
        </div>
        <h3>让想法成为作品</h3>
        <p>完成项目目标，留住共同建设的瞬间。</p>
        <div>
          <span>
            {hasDeadline
              ? new Date(project.deadline + "T12:00:00").toLocaleDateString(
                  "zh-CN",
                  { month: "long", day: "numeric" },
                )
              : "待设置目标日期"}
          </span>
          <strong>
            {!hasDeadline
              ? "日期待定"
              : days > 0
                ? `还有 ${days} 天`
                : days === 0
                  ? "今天截止"
                  : "已过截止日"}
          </strong>
        </div>
        <button onClick={() => ui.setView("tasks")}>
          看看接下来要做什么 <ArrowRight size={16} />
        </button>
      </section>
      <div className="team-motto">
        <CheckCircle size={19} />
        <span>进度被看见，贡献被记得。</span>
      </div>
    </aside>
  );
}
