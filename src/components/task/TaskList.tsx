import { useState } from "react";
import {
  Plus,
  List,
  Kanban,
  MagnifyingGlass,
  Check,
  Circle,
  ArrowUpRight,
  FunnelSimple,
} from "@phosphor-icons/react";
import type { Task, Member, Status, Project } from "@/types";
import { useAppStore } from "@/store/useAppStore";
import { Avatar } from "../Avatar";
const statusLabels = { todo: "待开始", in_progress: "进行中", done: "已完成" };
export function TaskList({
  tasks,
  members,
  projects,
  compact = false,
  scope: requestedScope,
  onCreate,
}: {
  tasks: Task[];
  members: Member[];
  projects: Project[];
  compact?: boolean;
  scope?: "team" | "mine";
  onCreate?: () => void;
}) {
  const ui = useAppStore();
  const scope = requestedScope || ui.scope;
  const createTask = onCreate || (() => ui.setCreatingTask(true));
  const [layout, setLayout] = useState<"list" | "kanban">("list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const filtered = tasks.filter(
    (t) =>
      (scope === "team" || t.assigneeId === "lin") &&
      t.title.toLowerCase().includes(query.toLowerCase()) &&
      (status === "all" || t.status === status),
  );
  const shown = compact
    ? filtered.filter((t) => t.status !== "done").slice(0, 4)
    : filtered;
  function row(t: Task) {
    const member = members.find((m) => m.id === t.assigneeId)!;
    return (
      <button
        className={`task-row ${t.status === "done" ? "is-done" : ""}`}
        key={t.id}
        onClick={() => ui.openTask(t.id)}
      >
        <span className={`task-check ${t.status}`}>
          {t.status === "done" ? (
            <Check size={12} weight="bold" />
          ) : t.status === "in_progress" ? (
            <span />
          ) : (
            <Circle size={17} />
          )}
        </span>
        <span className="task-name">
          {t.title}
          <small>
            {scope === "mine" &&
              `${projects.find((p) => p.id === t.projectId)?.name || ""} · `}
            {t.weight === 3 ? "Large" : t.weight === 2 ? "Medium" : "Small"} ·
            权重 {t.weight}
          </small>
        </span>
        <span className={`priority ${t.priority}`}>
          <i />
          {t.priority === "high"
            ? "高优先级"
            : t.priority === "medium"
              ? "中优先级"
              : "低优先级"}
        </span>
        <span className={`status-pill ${t.status}`}>
          {statusLabels[t.status]}
        </span>
        <span className="task-date">
          {t.deadline.slice(5).replace("-", "月")}日
        </span>
        <Avatar member={member} small />
      </button>
    );
  }
  return (
    <section className={`task-section ${compact ? "compact" : ""}`}>
      <div className="section-heading">
        <div>
          <h2>
            {compact ? "接下来，一起推进" : "任务空间"}
            <span className="count">{shown.length}</span>
          </h2>
          {compact && <p>把想法变成行动，让每一步都留下痕迹。</p>}
          {!compact && scope === "mine" && (
            <p>
              {ui.space === "personal"
                ? "汇总所有团队与项目中，由你负责的任务。"
                : "当前项目中，由你负责的任务。"}
            </p>
          )}
        </div>
        {compact ? (
          <button className="text-button" onClick={() => ui.setView("tasks")}>
            全部任务 <ArrowUpRight size={16} />
          </button>
        ) : (
          <button className="primary-button" onClick={createTask}>
            <Plus size={16} />
            新建任务
          </button>
        )}
      </div>
      {!compact && (
        <div className="task-toolbar">
          <label className="search">
            <MagnifyingGlass size={17} />
            <input
              aria-label="搜索任务"
              placeholder="搜索任务名称…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="filter">
            <FunnelSimple size={16} />
            <select
              aria-label="筛选任务状态"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">全部状态</option>
              {Object.entries(statusLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <div className="view-switch">
            <button
              className={layout === "list" ? "selected" : ""}
              aria-label="列表视图"
              onClick={() => setLayout("list")}
            >
              <List size={18} />
            </button>
            <button
              className={layout === "kanban" ? "selected" : ""}
              aria-label="看板视图"
              onClick={() => setLayout("kanban")}
            >
              <Kanban size={18} />
            </button>
          </div>
        </div>
      )}
      {layout === "list" ? (
        <div className="task-rows">
          {shown.length ? (
            scope === "mine" && !compact ? (
              projects
                .filter((p) => shown.some((t) => t.projectId === p.id))
                .map((p) => (
                  <div key={p.id}>
                    <h3 className="task-project-group">
                      {p.teamName} / {p.name}
                    </h3>
                    {shown.filter((t) => t.projectId === p.id).map(row)}
                  </div>
                ))
            ) : (
              shown.map(row)
            )
          ) : (
            <div className="empty-state">
              <Check size={28} />
              <h3>这里暂时没有任务</h3>
              <p>试试调整筛选，或创建一个新的小目标。</p>
            </div>
          )}
        </div>
      ) : (
        <div className="kanban">
          {(["todo", "in_progress", "done"] as Status[]).map((s) => (
            <div className="kanban-column" key={s}>
              <h3>
                <i className={s} />
                {statusLabels[s]}{" "}
                <span>{filtered.filter((t) => t.status === s).length}</span>
              </h3>
              {filtered.filter((t) => t.status === s).map(row)}
              {!filtered.some((t) => t.status === s) && (
                <p className="empty-column">还没有任务</p>
              )}
            </div>
          ))}
        </div>
      )}
      {compact && (
        <button className="quick-add" onClick={createTask}>
          <Plus size={16} />
          添加一个小目标
        </button>
      )}
    </section>
  );
}
