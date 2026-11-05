import { useEffect, useState } from "react";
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
  const ui = useAppStore(),
    [cursor, setCursor] = useState(new Date()),
    [selected, setSelected] = useState(dateKey(new Date())),
    [mode, setMode] = useState("month"),
    [member, setMember] = useState(""),
    [status, setStatus] = useState("");
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1),
    start = new Date(mode === "month" ? first : cursor);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const dates = Array.from({ length: mode === "month" ? 42 : 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d;
  });
  const active = tasks.filter(
    (t) =>
      !data.projects.find((p) => p.id === t.projectId)?.archived &&
      (!member || t.assigneeId === member) &&
      (!status || t.status === status),
  );
  const onDay = (t: Task, key: string) =>
    !!t.scheduleStart &&
    t.scheduleStart <= key &&
    (t.scheduleEnd || t.scheduleStart) >= key;
  const row = (t: Task) => (
    <button
      key={t.id}
      className="calendar-task"
      onClick={() => ui.openTask(t.id)}
    >
      <strong>
        {validCompletion(t) ? "✓ " : ""}
        {t.title}
      </strong>
      <small>
        {personal
          ? data.projects.find((p) => p.id === t.projectId)?.name
          : data.members.find((m) => m.id === t.assigneeId)?.name}{" "}
        ·{" "}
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
  return (
    <div className="task-calendar">
      <div className="calendar-toolbar">
        <button
          onClick={() =>
            setCursor(
              new Date(
                cursor.getFullYear(),
                cursor.getMonth() - (mode === "month" ? 1 : 0),
                mode === "month" ? 1 : cursor.getDate() - 7,
              ),
            )
          }
        >
          上一期
        </button>
        <strong>
          {cursor.getFullYear()}年{cursor.getMonth() + 1}月
        </strong>
        <button
          onClick={() =>
            setCursor(
              new Date(
                cursor.getFullYear(),
                cursor.getMonth() + (mode === "month" ? 1 : 0),
                mode === "month" ? 1 : cursor.getDate() + 7,
              ),
            )
          }
        >
          下一期
        </button>
        <button
          onClick={() => {
            setCursor(new Date());
            setSelected(dateKey(new Date()));
          }}
        >
          今天
        </button>
        <select
          aria-label="日历视图"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="month">月</option>
          <option value="week">周</option>
        </select>
      </div>
      <div className="calendar-toolbar">
        {!personal && (
          <select
            aria-label="筛选成员"
            value={member}
            onChange={(e) => setMember(e.target.value)}
          >
            <option value="">所有成员</option>
            {data.members.map((m) => (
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
        <button className="primary-button" onClick={() => onCreate(selected)}>
          新增待办
        </button>
      </div>
      <div className="calendar-grid">
        {"一二三四五六日".split("").map((x) => (
          <b key={x}>{x}</b>
        ))}
        {dates.map((d) => {
          const key = dateKey(d),
            items = active.filter((t) => onDay(t, key));
          return (
            <button
              key={key}
              className={selected === key ? "selected" : ""}
              onClick={() => setSelected(key)}
              aria-label={`${key} ${items.length}项待办`}
            >
              <b>{d.getDate()}</b>
              {items.slice(0, 3).map((t) => (
                <span key={t.id}>
                  {validCompletion(t) ? "✓ " : ""}
                  {t.title}
                </span>
              ))}
              {items.length > 3 && <small>另有{items.length - 3}项</small>}
            </button>
          );
        })}
      </div>
      <h3>{selected}</h3>
      {active.filter((t) => onDay(t, selected)).map(row)}
      {!active.some((t) => onDay(t, selected)) && (
        <p className="muted">当天暂无安排</p>
      )}
      <h3>未排期待办</h3>
      {active.filter((t) => !t.scheduleStart).map(row)}
      {!active.some((t) => !t.scheduleStart) && (
        <p className="muted">所有待办均已排期</p>
      )}
    </div>
  );
}
