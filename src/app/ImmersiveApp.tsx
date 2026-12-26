import { BrandLogo } from "@/components/BrandLogo";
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
import { TaskCalendar, ProjectTaskProgress } from "@/components/task/TaskCalendar";
import { TaskList } from "@/components/task/TaskList";
import { TaskDialog } from "@/components/task/TaskDialog";
import { ForestTodaySidebar } from "@/components/task/ForestTodaySidebar";
import { ProjectDialog } from "@/components/project/ProjectDialog";
import { InvitationDialog, MemberFeedback, TeamInvitations } from "@/components/project/TeamInvitations";
import { PersonalWorkProfile } from "@/components/project/PersonalWorkProfile";
import { RightPanel } from "@/components/project/RightPanel";
import { PetMessages } from "@/components/project/PetMessages";
import { usePetTime } from "@/components/project/usePetTime";
import { PointsMenu } from "@/components/project/PointsMenu";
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
import { sceneModuleProgress } from "@/utils/sceneTaskProgress";
import { personalTasks } from "@/utils/personalProgress";
const PersonalForest = lazy(
  () => import("@/personal-forest-preview/ForestPreview"),
);
const WorldCanvas = lazy(() => import("@/scene/WorldCanvas"));

export default function ImmersiveApp() {
  const data = useWorkspace(),
    ui = useAppStore();
  usePetTime();
  const [invitationToken, setInvitationToken] = useState(() => new URLSearchParams(location.search).get("invite"));
  const [invitedView, setInvitedView] = useState<{ projectId: string; memberId: string } | null>(null);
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
      data.projects.find((p) => !p.archived && p.id === ui.projectId) ||
      data.projects.find((p) => !p.archived),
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
  const currentProjects = useRef(data.projects);
  currentProjects.current = data.projects;
  useEffect(() => {
    const restore = () => {
      restoringUrl.current = true;
      const url = new URL(location.href);
      const params = url.searchParams;
      setInvitationToken(params.get("invite"));
      const id = params.get("project");
      if (
        params.get("space") === "team" &&
        currentProjects.current.some((p) => !p.archived && p.id === id)
      )
        ui.setProject(id!);
      else {
        ui.goPersonal();
        if (params.get("space") === "team") {
          params.set("space", "personal");
          params.delete("project");
          history.replaceState(history.state, "", url);
        }
      }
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
  }, [ui.setProject, ui.goPersonal]);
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
  function closeInvitation() {
    const url = new URL(location.href);
    url.searchParams.delete("invite");
    history.replaceState(history.state, "", url);
    setInvitationToken(null);
  }
  function openPersonalForest() {
    if (active === "pet" && petDirty && !window.confirm("Discard unsaved appearance changes?"))
      return;
    setChat(null);
    ui.goPersonal();
    setActive(null);
  }
  function panel(id: PanelId) {
    if (id === "account") {
      const member = data.members.find(({ id }) => id === "lin");
      return (
        <div className="forest-account">
          <strong>{member?.name ?? "Personal Workspace"}</strong>
          <p>Demo account</p>
          <button
            className="primary-button"
            onClick={openPersonalForest}
          >
            Back to Personal Forest
          </button>
          <PersonalWorkProfile data={data} active={active === "account"} />
        </div>
      );
    }
    if (id === "projects")
      return (
        <WorkspaceMenu
          data={data}
          personal={personal}
          projectId={project?.id}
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
              Recent Activity
            </button>
            <button
              className={teamTab === "members" ? "selected" : ""}
              onClick={() => setTeamTab("members")}
            >
              Members & Contributions
            </button>
          </div>
          {teamTab === "activity" ? (
            <RightPanel data={data} project={project} tasks={tasks} />
          ) : (
            <>
              <MembersPage tasks={tasks} members={teamMembers} project={project} />
              <TeamInvitations key={project.id} project={project} data={data} />
              <MemberFeedback key={`${project.id}-${invitedView?.memberId ?? "lin"}`}
                project={project} data={data}
                reviewerId={invitedView?.projectId === project.id ? invitedView.memberId : "lin"} />
              {invitedView?.projectId === project.id && (
                <button type="button" className="secondary-button" onClick={() => setInvitedView(null)}>
                  Switch back to my account
                </button>
              )}
            </>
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
              Scene & Progress
            </button>
            <button
              className={resultTab === "files" ? "selected" : ""}
              onClick={() => setResultTab("files")}
            >
              Project Deliverables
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
        />
      );
    return null;
  }
  return (
    <main
      className={`world-shell ${personal ? "world-forest-home" : ""} ${active ? "has-panel" : ""}`}
      aria-label="GridTogether Workspace"
    >
      <Suspense
        fallback={
          <div className="world-loading" role="status">
            <Tree size={30} />
            Loading scene…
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
            onPetInteraction={() => {
              try {
                workspaceService.awardForestInteraction();
              } catch (error) {
                toast.error((error as Error).message, { id: "points-save-failed" });
              }
            }}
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
      {personal && <PointsMenu care={data.petCare} />}
      {personal && (
        <ForestTodaySidebar
          tasks={tasks}
          projects={data.projects}
          onCreate={date => {
            setCalendarDate(date);
            ui.setCreatingTask(true);
          }}
          onOpen={ui.openTask}
          onSubmit={id => ui.openTask(id, "deliverable")}
        />
      )}
      {!personal && <header className="workspace-brand-header">
        <a className="world-brand workspace-brand-link" href={import.meta.env.BASE_URL} aria-label="GridTogether home" title="Back to home">
          <BrandLogo />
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
        <ProjectTaskProgress
          tasks={tasks}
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
            !window.confirm("Discard unsaved appearance changes?")
          )
            return;
          setActive(id);
        }}
        blocked={!!ui.taskId || ui.creatingTask || createProject || !!chat}
        personal={personal}
        onPersonal={openPersonalForest}
      >
        {panel}
      </FloatingWorkspace>
      {!personal && hint && (
        <div className="world-intro" role="status">
          <span>
            Scene Controls
            <br />
            <small>
              {personal
                ? "Drag to pan · Scroll to zoom · Select a plot for details"
                : project?.sceneTemplate === "pond" && (sceneModuleProgress(project, tasks).water ?? 0) > 0
                  ? "Drag across water for ripples · Drag land to rotate · Select a companion"
                  : !personal && project?.sceneTemplate === "dollhouse"
                    ? "Click the lid to open or close it · Drag stickers to move them"
                    : "Drag to rotate · Scroll to zoom · Select a companion"}
            </small>
          </span>
          <button
            aria-label="Dismiss controls"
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
        onCreated={() => {
          setTeamTab("members");
          setActive("team");
        }}
      />
      {invitationToken && (
        <InvitationDialog token={invitationToken} data={data} onClose={closeInvitation}
          onJoin={(projectId, memberId) => {
            closeInvitation();
            setInvitedView({ projectId, memberId });
            setTeamTab("members");
            setActive("team");
            ui.setProject(projectId);
          }} />
      )}
      <Toaster
        position="top-center"
        richColors
        closeButton
        containerAriaLabel="Notifications"
        toastOptions={{ closeButtonAriaLabel: "Dismiss notification" }}
      />
    </main>
  );
}
