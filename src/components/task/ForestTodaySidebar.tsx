import { useEffect, useState } from "react";
import {
  CaretDown,
  ListChecks,
  Plus,
  UploadSimple,
} from "@phosphor-icons/react";
import { dateKey } from "./TaskCalendar";
import { ForestFocusTimer } from "./ForestFocusTimer";
import type { Project, Task } from "@/types";

export function ForestTodaySidebar({
  tasks,
  projects,
  onCreate,
  onOpen,
  onSubmit,
}: {
  tasks: Task[];
  projects: Project[];
  onCreate: (date: string) => void;
  onOpen: (id: string) => void;
  onSubmit: (id: string) => void;
}) {
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [narrow, setNarrow] = useState(
    () => matchMedia("(max-width: 700px)").matches,
  );
  const [expandedOverride, setExpandedOverride] = useState<boolean>();
  const expanded = expandedOverride ?? !narrow;
  useEffect(() => {
    const media = matchMedia("(max-width: 700px)");
    const update = () => setNarrow(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const refresh = () => setToday(dateKey(new Date()));
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const openTasks = tasks.filter((task) => task.status !== "done");
  const todaysTasks = openTasks.filter(
    (task) =>
      task.deadline === today ||
      (task.scheduleStart &&
        task.scheduleStart <= today &&
        (task.scheduleEnd || task.scheduleStart) >= today),
  );
  const focusTasks = [
    ...todaysTasks,
    ...openTasks.filter((task) => !todaysTasks.includes(task)),
  ];

  return (
    <aside className="forest-today-sidebar" aria-label="Today's tasks and focus">
      <div className="forest-today-header">
        <h2>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="forest-today-body"
            onClick={() => setExpandedOverride(!expanded)}
          >
            <ListChecks size={18} aria-hidden="true" />
            Today's Tasks{" "}
            <span className="forest-today-count">{todaysTasks.length}</span>
            <CaretDown size={13} aria-hidden="true" />
          </button>
        </h2>
        <button
          type="button"
          className="forest-today-add"
          onClick={() => onCreate(today)}
          aria-label="Add a task for today"
          title="Add a task for today"
        >
          <Plus size={17} />
        </button>
      </div>
      <div id="forest-today-body" hidden={!expanded}>
        {todaysTasks.length ? (
          <ul className="forest-today-list">
            {todaysTasks.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  className="forest-today-task"
                  onClick={() => onOpen(task.id)}
                >
                  <strong>{task.title}</strong>
                  <small>
                    {
                      projects.find((project) => project.id === task.projectId)
                        ?.name
                    }{" "}
                    · {task.status === "in_progress" ? "In Progress" : "To Do"}
                  </small>
                </button>
                <button
                  type="button"
                  className="forest-today-submit"
                  onClick={() => onSubmit(task.id)}
                  aria-label={`Complete task or upload a deliverable · ${task.title}`}
                >
                  <UploadSimple size={14} aria-hidden="true" /> Complete / Upload
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="forest-today-empty">You're all caught up for today.</p>
        )}
        <ForestFocusTimer tasks={focusTasks} onSubmit={onSubmit} />
      </div>
    </aside>
  );
}
