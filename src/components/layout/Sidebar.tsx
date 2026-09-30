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
  { id: "overview", label: "项目概览", icon: SquaresFour },
  { id: "tasks", label: "任务空间", icon: CheckCircle },
  { id: "scene", label: "我们的小世界", icon: Tree },
  { id: "deliverables", label: "团队成果", icon: FolderSimple },
  { id: "members", label: "团队成员", icon: Users },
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
        <span className="brand-mark">
          <SquaresFour size={25} weight="fill" />
        </span>
        GridTogether<span className="brand-dot">.</span>
      </a>
      <div className="team-switch">
        <span className="team-symbol">
          <Leaf size={21} weight="duotone" />
        </span>
        <div>
          <strong>{project.teamName}</strong>
          <small>一起生长的创意小队</small>
        </div>
        <CaretDown size={14} />
      </div>
      <p className="nav-heading">工作空间</p>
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
        我的项目
        <button aria-label="创建项目" onClick={onCreate}>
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
        开启一个新项目
      </button>
      <div className="sidebar-bottom">
        <div className="growing-note">
          <div className="mini-sprout">
            <Leaf size={30} weight="duotone" />
          </div>
          <strong>小小进展，大大不同。</strong>
          <p>
            每一份努力，都在让
            <br />
            我们的小世界更完整。
          </p>
          <button onClick={() => ui.setView("scene")}>
            看看我们的树屋 <ArrowUpRight size={14} />
          </button>
        </div>
        <button
          className="export-button"
          onClick={() => workspaceService.exportData()}
        >
          <DownloadSimple size={17} />
          导出本地数据
        </button>
        <div className="profile">
          <Avatar member={data.members[0]} />
          <div>
            <strong>林小满</strong>
            <small>今天也一起加油</small>
          </div>
          <span className="profile-dot" />
        </div>
      </div>
    </aside>
  );
}
