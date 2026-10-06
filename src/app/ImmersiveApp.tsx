import { lazy, Suspense, useEffect, useState } from "react";
import { Toaster, toast } from "sonner";
import {
  Plus,
  Tree,
  House,
  Waves,
  ArrowCounterClockwise,
  DownloadSimple,
  Question,
  X,
  Check,
} from "@phosphor-icons/react";
import {
  FloatingWorkspace,
  type PanelId,
} from "@/components/layout/FloatingWorkspace";
import { useWorkspace, workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
import { TaskList } from "@/components/task/TaskList";
import { TaskDialog } from "@/components/task/TaskDialog";
import { ProjectDialog } from "@/components/project/ProjectDialog";
import { RightPanel } from "@/components/project/RightPanel";
import { CompanionPanel } from "@/components/project/CompanionPanel";
import { WorldProgress } from "@/components/project/WorldProgress";
import { DeliverablesPage, MembersPage } from "@/pages/SecondaryPages";
import { sceneConfig } from "@/scene/sceneConfig";
import { progressOf } from "@/utils/progress";
const WorldCanvas = lazy(() => import("@/scene/WorldCanvas"));
const icons = { treehouse: Tree, dollhouse: House, pond: Waves };
export default function ImmersiveApp() {
  const data = useWorkspace(),
    ui = useAppStore();
  const [active, setActive] = useState<PanelId | null>(null),
    [createProject, setCreateProject] = useState(false),
    [reset, setReset] = useState(0),
    [resultTab, setResultTab] = useState("progress"),
    [teamTab, setTeamTab] = useState("activity");
  const [hint, setHint] = useState(() => {
    try {
      return !localStorage.getItem("gt-world-intro");
    } catch {
      return true;
    }
  });
  const project =
      data.projects.find((p) => p.id === ui.projectId) || data.projects[0],
    tasks = data.tasks.filter((t) => t.projectId === project.id);
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    const warning = workspaceService.getLoadWarning();
    if (warning) toast.warning(warning);
  }, []);
  useEffect(() => {
    if (project.id !== ui.projectId) ui.setProject(project.id);
  }, [project.id, ui.projectId, ui.setProject]);
  useEffect(() => {
    if (ui.view === "tasks") {
      setActive("tasks");
      ui.setView("overview");
    }
    if (ui.view === "members") {
      setTeamTab("members");
      setActive("team");
      ui.setView("overview");
    }
  }, [ui.view, ui.setView]);
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => {
      setHint(false);
      try {
        localStorage.setItem("gt-world-intro", "1");
      } catch {
        /* The tip can reappear when storage is disabled. */
      }
    }, 8000);
    return () => clearTimeout(t);
  }, [hint]);
  function selectProject(id: string) {
    ui.setProject(id);
    setActive(null);
  }
  function panel(id: PanelId) {
    if (id === "projects")
      return (
        <div className="project-menu">
          <div className="world-brand">
            <Tree size={25} />
            <strong>
              GridTogether<span>.</span>
            </strong>
          </div>
          <div className="project-menu-list">
            {data.projects.map((p) => {
              const type = p.sceneTemplate || "treehouse",
                Icon = icons[type];
              return (
                <button
                  key={p.id}
                  aria-pressed={p.id === project.id}
                  className={p.id === project.id ? "selected" : ""}
                  onClick={() => selectProject(p.id)}
                >
                  <Icon size={25} weight="duotone" />
                  <span>
                    <strong>{p.name}</strong>
                    <small>
                      {p.teamName} · {sceneConfig[type].name}
                    </small>
                  </span>
                  {p.id === project.id && <Check size={17} />}
                </button>
              );
            })}
          </div>
          <button
            className="primary-button full-width"
            onClick={() => setCreateProject(true)}
          >
            <Plus size={17} />
            新建项目
          </button>
        </div>
      );
    if (id === "tasks")
      return (
        <>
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
            </button>
          </div>
          <TaskList
            tasks={ui.scope === "mine" ? data.tasks : tasks}
            members={data.members}
            projects={data.projects}
          />
        </>
      );
    if (id === "team")
      return (
        <>
          <div className="segmented">
            <button
              className={teamTab === "activity" ? "selected" : ""}
              onClick={() => setTeamTab("activity")}
            >
              近期动态
            </button>
            <button
              className={teamTab === "members" ? "selected" : ""}
              onClick={() => setTeamTab("members")}
            >
              成员与贡献
            </button>
          </div>
          {teamTab === "activity" ? (
            <RightPanel data={data} project={project} tasks={tasks} />
          ) : (
            <MembersPage tasks={tasks} members={data.members} />
          )}
        </>
      );
    if (id === "results")
      return (
        <>
          <div className="segmented">
            <button
              className={resultTab === "progress" ? "selected" : ""}
              onClick={() => setResultTab("progress")}
            >
              场景与进度
            </button>
            <button
              className={resultTab === "files" ? "selected" : ""}
              onClick={() => setResultTab("files")}
            >
              成果收藏
            </button>
          </div>
          {resultTab === "progress" ? (
            <WorldProgress project={project} tasks={tasks} />
          ) : (
            <DeliverablesPage tasks={tasks} members={data.members} />
          )}
        </>
      );
    if (id === "pet")
      return <CompanionPanel data={data} active={active === "pet"} />;
    return (
      <div className="world-settings">
        <h2>留一点空间，看见我们的世界</h2>
        <p>拖动旋转场景，滚轮或双指缩放。点选精灵认识队友。</p>
        <button
          className="secondary-button"
          onClick={() => setReset((n) => n + 1)}
        >
          <ArrowCounterClockwise size={18} />
          重置视角
        </button>
        <button
          className="secondary-button"
          onClick={() => {
            try {
              workspaceService.exportData();
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          <DownloadSimple size={18} />
          导出本地数据
        </button>
        <button className="secondary-button" onClick={() => setHint(true)}>
          <Question size={18} />
          查看操作提示
        </button>
        <p className="form-help">
          点击入口可固定栏目；按 Esc
          收起。触屏上轻点边缘入口即可展开。动画遵循系统的“减少动态效果”设置。
        </p>
        <p className="local-save">
          {project.name}
          <br />
          {sceneConfig[project.sceneTemplate || "treehouse"].name} · 当前任务{" "}
          {progressOf(tasks).percent}%
        </p>
      </div>
    );
  }
  return (
    <main className="world-shell" aria-label="GridTogether 协作空间">
      <Suspense
        fallback={
          <div className="world-loading" role="status">
            <Tree size={30} />
            正在走进我们的小世界…
          </div>
        }
      >
        <WorldCanvas
          key={project.id}
          project={project}
          data={data}
          tasks={tasks}
          reset={reset}
          onSelect={(id) => {
            setActive(id === "lin" ? "pet" : "team");
            if (id !== "lin") setTeamTab("members");
          }}
        />
      </Suspense>
      <FloatingWorkspace
        active={active}
        onActive={setActive}
        blocked={!!ui.taskId || ui.creatingTask || createProject}
        projectName={project.name}
      >
        {panel}
      </FloatingWorkspace>
      {hint && (
        <div className="world-intro" role="status">
          <span>
            鼠标移到边缘，展开你的工具
            <br />
            <small>拖动旋转 · 滚轮缩放 · 点击精灵互动</small>
          </span>
          <button
            aria-label="知道了"
            onClick={() => {
              setHint(false);
              try {
                localStorage.setItem("gt-world-intro", "1");
              } catch {
                /* Optional preference. */
              }
            }}
          >
            <X size={17} />
          </button>
        </div>
      )}
      <TaskDialog />
      <ProjectDialog
        open={createProject}
        onClose={() => setCreateProject(false)}
      />
      <Toaster position="top-center" richColors closeButton />
    </main>
  );
}
