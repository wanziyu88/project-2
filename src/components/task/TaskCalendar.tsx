import { projectMembers } from "@/utils/projectMembers";
import { CaretLeft, CaretRight, Plus } from "@phosphor-icons/react";
import { calendarColor } from "@/utils/calendarColors";
import { useEffect, useState, type CSSProperties } from "react";
import type { Task, Workspace, Project } from "@/types";
import { sceneTaskProgress } from "@/utils/sceneTaskProgress";
import { validCompletion } from "@/utils/islandProgress";
import { useAppStore } from "@/store/useAppStore";
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function weekTasks(
  tasks: Task[],
  projects: Project[],
  now = new Date(),
) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return tasks.filter(
    (t, i, a) =>
      a.findIndex((x) => x.id === t.id) === i &&
      !projects.find((p) => p.id === t.projectId)?.archived &&
      t.scheduleStart &&
      t.scheduleStart <= dateKey(end) &&
      (t.scheduleEnd || t.scheduleStart) >= dateKey(start),
  );
}
export function ProjectTaskProgress({ tasks, onOpen }: {
  tasks: Task[];
  onOpen: () => void;
}) {
  const { total, completed, percent } = sceneTaskProgress(tasks);
  return (
    <button className="weekly-progress" onClick={onOpen}>
      <span>
        {total ? `${completed} / ${total} project tasks completed` : "No project tasks"}{" "}
        <b>{percent}%</b>
      </span>
      <progress
        aria-label="Project task progress"
        max={total || 1}
        value={completed}
      />
    </button>
  );
}
export function TaskCalendar({
  tasks,
  data,
  personal,
  onCreate,
}: {
  tasks: Task[];
  data: Workspace;
  personal: boolean;
  onCreate: (date: string) => void;
}) {
  const ui = useAppStore();
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState(dateKey(new Date()));
  const [mode, setMode] = useState("month");
  const [member, setMember] = useState("");
  const [status, setStatus] = useState("");
  const [project, setProject] = useState("");
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = new Date(mode === "month" ? first : cursor);
  if (mode !== "day")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const dates = Array.from(
    { length: mode === "month" ? 42 : mode === "week" ? 7 : 1 },
    (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    },
  );
  const active = tasks.filter(
    (t) =>
      !data.projects.find((p) => p.id === t.projectId)?.archived &&
      (!member || t.assigneeId === member) &&
      (!status || t.status === status) &&
      (!project || t.projectId === project),
  );
  const onDay = (t: Task, key: string) =>
    !!t.scheduleStart &&
    t.scheduleStart <= key &&
    (t.scheduleEnd || t.scheduleStart) >= key;
  const selectDate = (d: Date) => {
    setSelected(dateKey(d));
    setCursor(d);
  };
  const move = (direction: number) => {
    const d = new Date(cursor);
    if (mode === "month") {
      d.setDate(1);
      d.setMonth(d.getMonth() + direction);
    } else d.setDate(d.getDate() + direction * (mode === "week" ? 7 : 1));
    selectDate(d);
  };
  const colorStyle = (t: Task) =>
    ({
      "--project-color": calendarColor(data.projects, t.projectId),
    }) as CSSProperties;
  const projectName = (t: Task) =>
    data.projects.find((p) => p.id === t.projectId)?.name || "Unknown Project";
  const row = (t: Task) => (
    <button
      key={t.id}
      className="calendar-task"
      style={colorStyle(t)}
      onClick={() => ui.openTask(t.id)}
    >
      <strong>
        {validCompletion(t) ? "✓ " : ""}
        {t.title}
      </strong>
      <small>
        {projectName(t)} ·{" "}
        {data.members.find((m) => m.id === t.assigneeId)?.name} ·{" "}
        {t.status === "done"
          ? "Completed"
          : t.status === "in_progress"
            ? "In Progress"
            : "To Do"}
        {t.deadline < dateKey(new Date()) && !validCompletion(t)
          ? " · Overdue"
          : ""}
      </small>
    </button>
  );
  const daily = active.filter((t) => onDay(t, selected));
  return (
    <div className={`task-calendar glass-calendar`}>
      <div className="calendar-toolbar calendar-primary-toolbar">
        <strong className="calendar-month-label">
          {cursor.toLocaleDateString("en-US", { month: "long" }).toUpperCase()}{" "}
          <small>{cursor.getFullYear()}</small>
        </strong>
        <button aria-label="Previous period" onClick={() => move(-1)}>
          <CaretLeft size={18} />
        </button>
        <button aria-label="Next period" onClick={() => move(1)}>
          <CaretRight size={18} />
        </button>
        <div className="calendar-modes" role="group" aria-label="Calendar view">
          {[
            ["week", "WEEK"],
            ["month", "MONTH"],
            ["day", "DAY"],
          ].map(([value, label]) => (
            <button
              key={value}
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setCursor(new Date(selected + "T12:00:00"));
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="calendar-toolbar calendar-filters">
        {personal ? (
          <select
            aria-label="Filter by project"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">All Projects</option>
            {data.projects
              .filter((p) => !p.archived)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        ) : (
          <select
            aria-label="Filter by member"
            value={member}
            onChange={(e) => setMember(e.target.value)}
          >
            <option value="">All Members</option>
            {projectMembers(data.projects.find(p => p.id === ui.projectId), data.members).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Completed</option>
        </select>
        {!personal && (
          <button onClick={() => onCreate(selected)}>New Task</button>
        )}
      </div>
      {mode !== "day" && (
        <div className={`calendar-grid calendar-${mode}`}>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => (
            <b key={x}>{x}</b>
          ))}
          {dates.map((d) => {
            const key = dateKey(d),
              items = active.filter((t) => onDay(t, key));
            return (
              <div
                key={key}
                className={`calendar-cell ${selected === key ? "selected" : ""} ${d.getMonth() !== cursor.getMonth() ? "outside-month" : ""}`}
              >
                <button
                  className="calendar-date"
                  aria-label={`${key} ${items.length} tasks`}
                  aria-pressed={selected === key}
                  onClick={() => {
                    setSelected(key);
                  }}
                >
                  {d.getDate()}
                  {key === dateKey(new Date()) && <small> Today</small>}
                </button>
                <span className="calendar-mobile-count" aria-hidden="true">
                  {items.length ? `${items.length}` : ""}
                </span>
                {items.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    className="calendar-chip"
                    style={colorStyle(t)}
                    title={`${t.title} · ${projectName(t)}`}
                    onClick={() => {
                      setSelected(key);
                      ui.openTask(t.id);
                    }}
                  >
                    {validCompletion(t) ? "✓ " : ""}
                    {t.title}
                  </button>
                ))}
                {items.length > 3 && (
                  <button
                    className="calendar-overflow"
                    onClick={() => {
                      selectDate(d);
                      setMode("day");
                    }}
                  >
                    +{items.length - 3} more
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="calendar-agenda" aria-live="polite">
        <h3>{selected}</h3>
        {daily.map(row)}
        {!daily.length && <p className="muted">No tasks scheduled</p>}
      </div>
      {personal && (
        <button
          className="calendar-add"
          aria-label="New Task"
          onClick={() => onCreate(selected)}
        >
          <Plus size={30} />
          <span className="calendar-add-hint" aria-hidden="true">New Task</span>
        </button>
      )}
    </div>
  );
}
