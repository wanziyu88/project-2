import { projectMembers } from "@/utils/projectMembers";
import { ArrowRight, Flag, Sparkle } from "@phosphor-icons/react";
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
  const members = projectMembers(project, data.members);
  const activities = data.activities.filter((a) => a.projectId === project.id);
  const days = daysUntil(project.deadline);
  const hasDeadline = Number.isFinite(days);
  return (
    <aside className="right-panel">
      <section>
        <div className="rail-heading">
          <h2>Team Members</h2>
          <span>{members.length} members</span>
        </div>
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
                    {m.id === "lin" && <small>You</small>}
                  </strong>
                  <p>{active ? active.title : "No active tasks"}</p>
                </div>
                <span className={`member-state ${active ? "working" : ""}`} />
              </button>
            );
          })}
        </div>
      </section>
      <section className="activity-section">
        <div className="rail-heading">
          <h2>Project Activity</h2>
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
            <p className="muted">No activity yet</p>
          )}
        </div>
      </section>
      <section className="milestone">
        <div className="rail-heading">
          <h2>
            <Flag size={17} />
            Project Deadline
          </h2>
        </div>
        <div>
          <span>
            {hasDeadline
              ? new Date(project.deadline + "T12:00:00").toLocaleDateString(
                  "en-US",
                  { month: "long", day: "numeric" },
                )
              : "No due date"}
          </span>
          {hasDeadline && (
            <strong>
              {days > 0 ? `${days} days left` : days === 0 ? "Due today" : "Overdue"}
            </strong>
          )}
        </div>
        <button onClick={() => ui.setView("tasks")}>
          View Tasks <ArrowRight size={16} />
        </button>
      </section>
    </aside>
  );
}
