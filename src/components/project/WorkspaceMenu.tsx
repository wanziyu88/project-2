import { BrandLogo } from "@/components/BrandLogo";
import {
  Tree,
  House,
  Waves,
  Check,
  Plus,
  ArrowUpRight,
} from "@phosphor-icons/react";
import type { Project, Workspace } from "@/types";
import { personalTasks } from "@/utils/personalProgress";
const icons = { treehouse: Tree, dollhouse: House, pond: Waves };
function ProjectChoices({
  projects,
  selected,
  onSelect,
}: {
  projects: Project[];
  selected?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="project-menu-list">
      {projects.map((p) => {
        const template = p.sceneTemplate || "treehouse",
          Icon = icons[template];
        return (
          <button
            key={p.id}
            aria-pressed={selected === p.id}
            className={selected === p.id ? "selected" : ""}
            onClick={() => onSelect(p.id)}
          >
            <Icon size={25} weight="duotone" />
            <span>
              <strong>{p.name}</strong>
              <small>
                {p.teamName}
              </small>
            </span>
            {selected === p.id ? (
              <Check size={17} />
            ) : (
              <ArrowUpRight size={16} />
            )}
          </button>
        );
      })}
    </div>
  );
}
export function WorkspaceMenu({
  data,
  personal,
  projectId,
  onSelect,
  onCreate,
}: {
  data: Workspace;
  personal: boolean;
  projectId?: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="project-menu">
      <a className="world-brand" href={import.meta.env.BASE_URL} aria-label="GridTogether home">
        <BrandLogo />
      </a>
      <h2 className="space-group-heading">Team Projects</h2>
      <ProjectChoices
        projects={data.projects.filter(p=>!p.archived)}
        selected={personal ? undefined : projectId}
        onSelect={onSelect}
      />
      <button className="primary-button full-width" onClick={onCreate}>
        <Plus size={17} />
        New Project
      </button>
    </div>
  );
}
export function PersonalProjects({
  data,
  onSelect,
  onCreate,
}: {
  data: Workspace;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  const mine = personalTasks(data),
    projects = data.projects.filter((p) =>
      !p.archived && mine.some((t) => t.projectId === p.id),
    );
  return (
    <div>
      <p className="panel-description">
        My Team Projects
      </p>
      <ProjectChoices projects={projects} onSelect={onSelect} />
      {!projects.length && (
        <p className="form-help">
          No team projects yet. Open Projects to browse the workspace.
        </p>
      )}
      <button className="secondary-button full-width" onClick={onCreate}>
        <Plus size={17} />
        New Project
      </button>
    </div>
  );
}
