import { useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import {
  Plus,
  CaretRight,
  Leaf,
  Sun,
  Moon,
  CheckCircle,
  ChartPieSlice,
  CalendarBlank,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { Sidebar } from "@/components/layout/Sidebar";
import { useWorkspace, workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
import { ScenePanel } from "@/components/project/ScenePanel";
import { RightPanel } from "@/components/project/RightPanel";
import { TaskList } from "@/components/task/TaskList";
import { TaskDialog } from "@/components/task/TaskDialog";
import { ProjectDialog } from "@/components/project/ProjectDialog";
import { Avatar } from "@/components/Avatar";
import { DeliverablesPage, MembersPage } from "@/pages/SecondaryPages";
import { daysUntil, progressOf } from "@/utils/progress";
const viewNames = {
  overview: "项目概览",
  tasks: "任务空间",
  scene: "我们的小世界",
  deliverables: "团队成果",
  members: "团队成员",
};
export default function App() {
  const data = useWorkspace();
  const ui = useAppStore();
  const [createProject, setCreateProject] = useState(false);
  const [dark, setDark] = useState(
    () => localStorage.getItem("gt-theme") === "dark",
  );
  const project =
    data.projects.find((p) => p.id === ui.projectId) ?? data.projects[0];
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const progress = progressOf(tasks);
  const mine = data.tasks.filter((t) => t.assigneeId === "lin");
  const relevant = ui.scope === "mine" ? mine : tasks;
  const done = relevant.filter((t) => t.status === "done").length;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("gt-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    const warning = workspaceService.getLoadWarning();
    if (warning) toast.warning(warning);
  }, []);
  return (
    <div className="app-shell">
      <Sidebar onCreate={() => setCreateProject(true)} />
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>{project.teamName}</span>
            <CaretRight size={13} />
            <strong>{viewNames[ui.view]}</strong>
          </div>
          <div className="topbar-actions">
            <span className="demo-label">
              <span />
              本地演示 · 自动保存
            </span>
            <button
              className="icon-button"
              aria-label={dark ? "切换浅色模式" : "切换深色模式"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Avatar member={data.members[0]} small />
          </div>
        </header>
        <div className="page-content">
          <div className="greeting">
            <div>
              <div className="greeting-kicker">
                <Leaf size={16} />
                把日常的努力，变成共同的风景
              </div>
              <h1>
                {ui.view === "overview"
                  ? "一起，让想法生长"
                  : viewNames[ui.view]}
                <span className="heading-leaf">
                  <Leaf size={31} weight="duotone" />
                </span>
              </h1>
              <p>
                {project.description ||
                  "从第一个小目标开始，共同建设属于我们的世界。"}
              </p>
            </div>
            <button
              className="primary-button"
              onClick={() => ui.setCreatingTask(true)}
            >
              <Plus size={18} />
              新建任务
            </button>
          </div>
          <div className="project-strip">
            <div className="project-title">
              <span className="project-tree">
                <Leaf size={21} weight="duotone" />
              </span>
              <strong>{project.name}</strong>
              <span className="project-status">
                {progress.percent === 100 ? "已完成" : "进行中"}
              </span>
            </div>
            <div className="avatar-stack">
              {data.members.map((m) => (
                <Avatar key={m.id} member={m} small />
              ))}
              <button
                aria-label="查看团队成员"
                onClick={() => ui.setView("members")}
              >
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
          <div className="workspace-controls">
            <div className="segmented">
              <button
                className={ui.scope === "team" ? "selected" : ""}
                onClick={() => ui.setScope("team")}
              >
                团队待办
              </button>
              <button
                className={ui.scope === "mine" ? "selected" : ""}
                onClick={() => ui.setScope("mine")}
              >
                我的待办
                <span>{mine.filter((t) => t.status !== "done").length}</span>
              </button>
            </div>
            <span className="date-label">
              <CalendarBlank size={15} />
              {new Date().toLocaleDateString("zh-CN", {
                month: "long",
                day: "numeric",
                weekday: "long",
              })}
            </span>
          </div>
          <div className="main-grid">
            <main className="main-column">
              {ui.view === "overview" && (
                <>
                  <div className="stats-row">
                    <div className="stat">
                      <span className="stat-icon green">
                        <ChartPieSlice size={22} weight="duotone" />
                      </span>
                      <div>
                        <p>项目总进度</p>
                        <strong>
                          {progress.percent}
                          <small>%</small>
                        </strong>
                      </div>
                      <div className="tiny-progress">
                        <span style={{ width: progress.percent + "%" }} />
                      </div>
                    </div>
                    <div className="stat">
                      <span className="stat-icon lavender">
                        <CheckCircle size={22} weight="duotone" />
                      </span>
                      <div>
                        <p>
                          {ui.scope === "mine"
                            ? "我的已完成任务"
                            : "团队已完成任务"}
                        </p>
                        <strong>
                          {done}
                          <small> / {relevant.length}</small>
                        </strong>
                      </div>
                    </div>
                    <div className="stat">
                      <span className="stat-icon sand">
                        <CalendarBlank size={22} weight="duotone" />
                      </span>
                      <div>
                        <p>距离项目截止</p>
                        <strong>
                          {Math.max(0, daysUntil(project.deadline))}
                          <small> 天</small>
                        </strong>
                      </div>
                    </div>
                  </div>
                  <ScenePanel
                    project={project}
                    tasks={tasks}
                    members={data.members}
                  />
                  <TaskList
                    tasks={ui.scope === "mine" ? data.tasks : tasks}
                    members={data.members}
                    projects={data.projects}
                    compact
                  />
                </>
              )}
              {ui.view === "tasks" && (
                <TaskList
                  tasks={ui.scope === "mine" ? data.tasks : tasks}
                  members={data.members}
                  projects={data.projects}
                />
              )}{" "}
              {ui.view === "scene" && (
                <ScenePanel
                  project={project}
                  tasks={tasks}
                  members={data.members}
                  full
                />
              )}
              {ui.view === "deliverables" && (
                <DeliverablesPage tasks={tasks} members={data.members} />
              )}{" "}
              {ui.view === "members" && (
                <MembersPage tasks={tasks} members={data.members} />
              )}
              <footer className="page-footer">
                <span className="footer-mark">
                  <Leaf size={13} />
                  Built by us. Grown together.
                </span>
                <span>演示数据仅保存在当前浏览器</span>
              </footer>
            </main>
            <RightPanel data={data} project={project} tasks={tasks} />
          </div>
        </div>
      </div>
      <TaskDialog />
      <ProjectDialog
        open={createProject}
        onClose={() => setCreateProject(false)}
      />
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
