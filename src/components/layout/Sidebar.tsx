import { BrandLogo } from "@/components/BrandLogo";
import {
  SquaresFour,
  CheckCircle,
  Tree,
  FolderSimple,
  Users,
  Plus,
  CaretDown,
  ArrowUpRight,
  DownloadSimple,
  Leaf,
} from "@phosphor-icons/react";
import { useAppStore } from "@/store/useAppStore";
import { workspaceService, useWorkspace } from "@/services/workspaceService";
import { Avatar } from "../Avatar";
import type { View } from "@/types";
const nav: { id: View; label: string; icon: typeof SquaresFour }[] = [
  { id: "overview", label: "Project Overview", icon: SquaresFour },
  { id: "tasks", label: "Task List", icon: CheckCircle },
  { id: "scene", label: "Team Scene", icon: Tree },
  { id: "deliverables", label: "Team Deliverables", icon: FolderSimple },
  { id: "members", label: "Team Members", icon: Users },
];
export function Sidebar({ onCreate }: { onCreate: () => void }) {
  const ui = useAppStore();
  const data = useWorkspace();
  const project =
    data.projects.find((p) => p.id === ui.projectId) ?? data.projects[0];
  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          ui.setView("overview");
        }}
      >
        <BrandLogo />
      </a>
      <div className="team-switch">
        <span className="team-symbol">
          <Leaf size={21} weight="duotone" />
        </span>
        <div>
          <strong>{project.teamName}</strong>
          <small>Workspace</small>
        </div>
        <CaretDown size={14} />
      </div>
      <p className="nav-heading">Workspace</p>
      <nav>
        {nav.map((item) => (
          <button
            key={item.id}
            className={ui.view === item.id ? "nav-item active" : "nav-item"}
            onClick={() => ui.setView(item.id)}
          >
            <item.icon
              size={20}
              weight={ui.view === item.id ? "fill" : "regular"}
            />
            {item.label}
            {item.id === "tasks" && (
              <span className="nav-count">
                {
                  data.tasks.filter(
                    (t) => t.projectId === project.id && t.status !== "done",
                  ).length
                }
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="nav-heading project-heading">
        My Projects
        <button aria-label="Create Project" onClick={onCreate}>
          <Plus size={16} />
        </button>
      </div>
      <div className="project-nav">
        {data.projects.map((p) => (
          <button
            key={p.id}
            className={project.id === p.id ? "selected" : ""}
            onClick={() => ui.setProject(p.id)}
          >
            <span className="project-bullet" />
            {p.name.split(" · ")[0]}
            {project.id === p.id && <span className="live-dot" />}
          </button>
        ))}
      </div>
      <button className="add-project" onClick={onCreate}>
        <Plus size={17} />
        New Project
      </button>
      <div className="sidebar-bottom">
        <div className="growing-note">
          <div className="mini-sprout">
            <Leaf size={30} weight="duotone" />
          </div>
          <strong>Team Scene</strong>
          <p>
            See how this project's scene is taking shape.
          </p>
          <button onClick={() => ui.setView("scene")}>
            View Scene <ArrowUpRight size={14} />
          </button>
        </div>
        <button
          className="export-button"
          onClick={() => workspaceService.exportData()}
        >
          <DownloadSimple size={17} />
          Export Local Data
        </button>
        <div className="profile">
          <Avatar member={data.members[0]} />
          <div>
            <strong>Xiaoman Lin</strong>
            <small>Demo account</small>
          </div>
          <span className="profile-dot" />
        </div>
      </div>
    </aside>
  );
}
