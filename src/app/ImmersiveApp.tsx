import { ForestBrandMark } from "@/components/layout/ForestHomeIcons";
import { projectMembers } from "@/utils/projectMembers";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Toaster, toast } from "sonner";
import {
  Tree,
  ArrowCounterClockwise,
  DownloadSimple,
  Question,
  X,
} from "@phosphor-icons/react";
import {
  FloatingWorkspace,
  type PanelId,
} from "@/components/layout/FloatingWorkspace";
import { useWorkspace, workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
import { TaskCalendar, WeeklyProgress } from "@/components/task/TaskCalendar";
import { TaskList } from "@/components/task/TaskList";
import { TaskDialog } from "@/components/task/TaskDialog";
import { ProjectDialog } from "@/components/project/ProjectDialog";
import { RightPanel } from "@/components/project/RightPanel";
import { PetMessages } from "@/components/project/PetMessages";
import { usePetTime } from "@/components/project/usePetTime";
import { companionOf, forestCompanion } from "@/utils/companion";
import { CompanionPanel } from "@/components/project/CompanionPanel";
import { WorldProgress } from "@/components/project/WorldProgress";
import { DeliverablesPage, MembersPage } from "@/pages/SecondaryPages";
import { sceneConfig } from "@/scene/sceneConfig";
import { progressOf } from "@/utils/progress";
import {
  WorkspaceMenu,
  PersonalProjects,
} from "@/components/project/WorkspaceMenu";
import { PersonalProgress } from "@/components/project/PersonalProgress";
import { personalTasks } from "@/utils/personalProgress";
const PersonalForest = lazy(
  () => import("@/personal-forest-preview/ForestPreview"),
);
const WorldCanvas = lazy(() => import("@/scene/WorldCanvas"));

export default function ImmersiveApp() {
  const data = useWorkspace(),
    ui = useAppStore();
  usePetTime();
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [petDirty, setPetDirty] = useState(false);
  const [chat, setChat] = useState<{ project: string; target: string } | null>(
    null,
  );
  const [calendarDate, setCalendarDate] = useState("");
  const [active, setActive] = useState<PanelId | null>(() => {
      const p = new URLSearchParams(location.search).get("panel");
      return [
        "tasks",
        "pet",
        "projects",
        "account",
        "team",
        "results",
      ].includes(p || "")
        ? (p as PanelId)
        : null;
    }),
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
    personal = ui.space === "personal" || !project,
    tasks = personal
      ? personalTasks(data)
      : data.tasks.filter((t) => t.projectId === project?.id);
  const teamMembers = personal
    ? data.members
    : projectMembers(project, data.members);
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    const warning = workspaceService.getLoadWarning();
    if (warning) toast.warning(warning, { id: "workspace-load-warning" });
  }, []);
  useEffect(() => {
    if (ui.space === "team") {
      if (!project) ui.goPersonal();
      else if (project.id !== ui.projectId) ui.setProject(project.id);
    }
  }, [project?.id, ui.projectId, ui.space, ui.setProject, ui.goPersonal]);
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
  const restoringUrl = useRef(false);
  useEffect(() => {
    const restore = () => {
      restoringUrl.current = true;
      const params = new URLSearchParams(location.search);
      const id = params.get("project");
      if (
        params.get("space") === "team" &&
        data.projects.some((p) => p.id === id)
      )
        ui.setProject(id!);
      else ui.goPersonal();
      const p = params.get("panel");
      setActive(
        ["tasks", "pet", "projects", "account", "team", "results"].includes(
          p || "",
        )
          ? (p as PanelId)
          : null,
      );
      queueMicrotask(() => {
        restoringUrl.current = false;
      });
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [data.projects]);
  useEffect(() => {
    if (restoringUrl.current) return;
    const url = new URL(location.href);
    const previousSpace = url.searchParams.get("space");
    const previousProject = url.searchParams.get("project");
    url.searchParams.set("space", personal ? "personal" : "team");
    if (!personal && project) url.searchParams.set("project", project.id);
    else url.searchParams.delete("project");
    if (active) url.searchParams.set("panel", active);
    else url.searchParams.delete("panel");
    if (url.href !== location.href) {
      const navigation = previousSpace !== url.searchParams.get("space") || previousProject !== url.searchParams.get("project");
      if (navigation) history.pushState(null, "", url);
      else history.replaceState(null, "", url);
    }
  }, [personal, project?.id, active]);
  function selectProject(id: string) {
    setChat(null);
    ui.setProject(id);
    setActive(null);
  }
  function panel(id: PanelId) {
    if (id === "account") {
      const member = data.members.find(({ id }) => id === "lin");
      return (
        <div className="forest-account">
          <strong>{member?.name ?? "个人空间"}</strong>
          <p>本地演示账号</p>
          <button
            className="primary-button"
            onClick={() => {
              ui.goPersonal();
              setActive(null);
            }}
          >
            返回个人森林
          </button>
        </div>
      );
    }
    if (id === "projects")
      return (
        <WorkspaceMenu
          data={data}
          personal={personal}
          projectId={project?.id}
          onPersonal={() => {
            ui.goPersonal();
            setActive(null);
          }}
          onSelect={selectProject}
          onCreate={() => setCreateProject(true)}
        />
      );
    if (id === "tasks")
      return (
        <TaskCalendar
          tasks={tasks}
          data={data}
          personal={personal}
          onCreate={(date) => {
            setCalendarDate(date);
            ui.setCreatingTask(true);
          }}
        />
      );
    if (id === "team" && personal)
      return (
        <PersonalProjects
          data={data}
          onSelect={selectProject}
          onCreate={() => setCreateProject(true)}
        />
      );
    if (id === "team" && project)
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
            <MembersPage
              tasks={tasks}
              members={teamMembers}
              project={project}
            />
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
            personal ? (
              <PersonalProgress data={data} />
            ) : (
              project && (
                <WorldProgress
                  project={project}
                  tasks={tasks}
                  members={teamMembers}
                />
              )
            )
          ) : (
            <DeliverablesPage
              tasks={tasks}
              members={teamMembers}
              projects={personal ? data.projects : undefined}
            />
          )}
        </>
      );
    if (id === "pet")
      return (
        <CompanionPanel
          data={data}
          active={active === "pet"}
          onDirty={setPetDirty}
          onMessages={
            project
              ? () => {
                  setActive(null);
                  setChat({ project: project.id, target: "lin" });
                }
              : undefined
          }
          onPersonal={
            personal
              ? undefined
              : () => {
                  ui.goPersonal();
                  setActive("pet");
                }
          }
        />
      );
    return null;
  }
  return (
    <main
      className={`world-shell ${personal ? "world-forest-home" : ""} ${active ? "has-panel" : ""}`}
      aria-label="GridTogether 协作空间"
    >
      <Suspense
        fallback={
          <div className="world-loading" role="status">
            <Tree size={30} />
            正在走进我们的小世界…
          </div>
        }
      >
        {personal ? (
          <PersonalForest
            embedded
            pet={forestCompanion(
              companionOf(
                data,
                data.members.find((member) => member.id === "lin")!,
              ),
            )}
            interactionBlocked={!!active || !!ui.taskId || ui.creatingTask}
            workspaceRecords={data.forestMemories?.lin ?? []}
            onRecordsChange={workspaceService.saveForestRecords}
            onCreateTask={() => ui.setCreatingTask(true)}
            reset={reset}
          />
        ) : (
          <WorldCanvas
            key={project?.id}
            personal={personal}
            project={project}
            data={data}
            tasks={tasks}
            reset={reset}
            chatTarget={
              chat?.project === project?.id ? chat?.target : undefined
            }
            onSelect={(target) => {
              if (project) setChat({ project: project.id, target });
            }}
          />
        )}
      </Suspense>
      {!personal && <header className="workspace-brand-header">
        <a className="world-brand workspace-brand-link" href={import.meta.env.BASE_URL} aria-label="GridTogether，返回落地页" title="返回落地页">
          <ForestBrandMark /><strong translate="no">GridTogether</strong>
        </a>
      </header>}
      {!personal && project && chat?.project === project.id && (
        <PetMessages
          key={project.id}
          project={project}
          data={data}
          target={chat.target}
          drafts={chatDrafts}
          onDraft={(key, value) =>
            setChatDrafts((drafts) => ({ ...drafts, [key]: value }))
          }
          onTarget={(target) =>
            setChat(target ? { project: project.id, target } : null)
          }
        />
      )}
      {!personal && (
        <WeeklyProgress
          tasks={tasks}
          projects={data.projects}
          onOpen={() => setActive("tasks")}
        />
      )}
      <FloatingWorkspace
        active={active}
        onActive={(id) => {
          if (
            active === "pet" &&
            id !== "pet" &&
            petDirty &&
            !window.confirm("放弃未保存的精灵外观？")
          )
            return;
          setActive(id);
        }}
        blocked={!!ui.taskId || ui.creatingTask || createProject || !!chat}
        personal={personal}
        projectName={personal ? "GridTogether" : project?.name || ""}
      >
        {panel}
      </FloatingWorkspace>
      {!personal && hint && (
        <div className="world-intro" role="status">
          <span>
            鼠标移到边缘，展开你的工具
            <br />
            <small>
              {personal
                ? "拖动平移 · 靠近放大 · 点击查看任务记忆"
                : project?.sceneTemplate === "pond"
                  ? "拖动水面划水 · 拖动陆地旋转 · 点击精灵互动"
                  : !personal && project?.sceneTemplate === "dollhouse"
                    ? "点击箱盖开合 · 上盖贴纸可拖动摆放"
                    : "拖动旋转 · 滚轮缩放 · 点击精灵互动"}
            </small>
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
      <TaskDialog initialDate={calendarDate} />
      <ProjectDialog
        open={createProject}
        onClose={() => setCreateProject(false)}
      />
      <Toaster position="top-center" richColors closeButton />
    </main>
  );
}
