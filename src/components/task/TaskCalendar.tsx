import { projectMembers } from "@/utils/projectMembers";
import { CaretLeft, CaretRight, Plus } from "@phosphor-icons/react";
import { calendarColor } from "@/utils/calendarColors";
import { useEffect, useState, type CSSProperties } from "react";
import type { Task, Workspace, Project } from "@/types";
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
export function WeeklyProgress({
  tasks,
  projects,
  onOpen,
}: {
  tasks: Task[];
  projects: Project[];
  onOpen: () => void;
}) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(i);
  }, []);
  const all = weekTasks(tasks, projects, now),
    done = all.filter(validCompletion).length,
    percent = all.length ? Math.round((done / all.length) * 100) : 0;
  return (
    <button className="weekly-progress" onClick={onOpen}>
      <span>
        {all.length ? "本周已完成" : "本周暂无安排"} {done} / {all.length} 项{" "}
        <b>{percent}%</b>
      </span>
      <progress
        aria-label="本周待办完成进度"
        max={all.length || 1}
        value={done}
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
    data.projects.find((p) => p.id === t.projectId)?.name || "未知项目";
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
          ? "已完成"
          : t.status === "in_progress"
            ? "进行中"
            : "待办"}
        {t.deadline < dateKey(new Date()) && !validCompletion(t)
          ? " · 已逾期"
          : ""}
      </small>
    </button>
  );
  const daily = active.filter((t) => onDay(t, selected));
  const unscheduled = active.filter((t) => !t.scheduleStart);
  return (
    <div className={`task-calendar glass-calendar`}>
      <div className="calendar-toolbar calendar-primary-toolbar">
        <strong className="calendar-month-label">
          {cursor.toLocaleDateString("en-US", { month: "long" }).toUpperCase()}{" "}
          <small>{cursor.getFullYear()}</small>
        </strong>
        <button aria-label="上一期" onClick={() => move(-1)}>
          <CaretLeft size={18} />
        </button>
        <button aria-label="下一期" onClick={() => move(1)}>
          <CaretRight size={18} />
        </button>
        <div className="calendar-modes" role="group" aria-label="日历视图">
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
        <button onClick={() => selectDate(new Date())}>今天</button>
        {personal ? (
          <select
            aria-label="筛选项目"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">全部项目</option>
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
            aria-label="筛选成员"
            value={member}
            onChange={(e) => setMember(e.target.value)}
          >
            <option value="">所有成员</option>
            {projectMembers(data.projects.find(p => p.id === ui.projectId), data.members).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="筛选状态"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">全部状态</option>
          <option value="todo">待办</option>
          <option value="in_progress">进行中</option>
          <option value="done">已完成</option>
        </select>
        {!personal && (
          <button onClick={() => onCreate(selected)}>新增待办</button>
        )}
      </div>
      {mode !== "day" && (
        <div className={`calendar-grid calendar-${mode}`}>
          {"一二三四五六日".split("").map((x) => (
            <b key={x}>周{x}</b>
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
                  aria-label={`${key} ${items.length}项待办`}
                  aria-pressed={selected === key}
                  onClick={() => {
                    setSelected(key);
                  }}
                >
                  {d.getDate()}
                  {key === dateKey(new Date()) && <small> 今天</small>}
                </button>
                <span className="calendar-mobile-count" aria-hidden="true">
                  {items.length ? `${items.length} 项` : ""}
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
                    另有 {items.length - 3} 项
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="calendar-agenda" aria-live="polite">
        <h3>
          {selected} <span>日程 · {daily.length}</span>
        </h3>
        {daily.map(row)}
        {!daily.length && <p className="muted">当天暂无安排</p>}
        <details className="calendar-unscheduled">
          <summary>未排期待办 · {unscheduled.length}</summary>
          {unscheduled.map(row)}
          {!unscheduled.length && <p className="muted">所有待办均已排期</p>}
        </details>
      </div>
      {personal && (
        <button
          className="calendar-add"
          aria-label="新增待办"
          title={`在 ${selected} 新增待办`}
          onClick={() => onCreate(selected)}
        >
          <Plus size={30} />
        </button>
      )}
    </div>
  );
}
