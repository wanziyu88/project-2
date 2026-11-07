import {
  Buildings,
  Tree,
  House,
  Waves,
  Check,
  Plus,
  ArrowUpRight,
} from "@phosphor-icons/react";
import type { Project, Workspace } from "@/types";
import { sceneConfig } from "@/scene/sceneConfig";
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
                {p.teamName} · {sceneConfig[template].name}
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
  onPersonal,
  onSelect,
  onCreate,
}: {
  data: Workspace;
  personal: boolean;
  projectId?: string;
  onPersonal: () => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="project-menu">
      <a className="world-brand" href={import.meta.env.BASE_URL} aria-label="GridTogether，返回落地页">
        <Tree size={25} />
        <strong>
          GridTogether<span>.</span>
        </strong>
      </a>
      <h2 className="space-group-heading">个人空间</h2>
      <div className="project-menu-list">
        <button
          className={personal ? "selected" : ""}
          aria-pressed={personal}
          onClick={onPersonal}
        >
          <Tree size={27} weight="duotone" />
          <span>
            <strong>个人森林</strong>
            <small>收集各团队中由我完成的任务</small>
          </span>
          {personal && <Check size={17} />}
        </button>
      </div>
      <details><summary>已归档项目</summary>{data.projects.filter(p=>p.archived).map(p=><div key={p.id} style={{padding:12}}><strong>{p.name}</strong>{data.tasks.filter(t=>t.projectId===p.id).map(t=><p key={t.id}>✓ {t.title}</p>)}</div>)}</details>
      <h2 className="space-group-heading">团队项目</h2>
      <ProjectChoices
        projects={data.projects.filter(p=>!p.archived)}
        selected={personal ? undefined : projectId}
        onSelect={onSelect}
      />
      <button className="primary-button full-width" onClick={onCreate}>
        <Plus size={17} />
        新建项目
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
      mine.some((t) => t.projectId === p.id),
    );
  return (
    <div>
      <p className="panel-description">
        这里是你负责的任务所在的团队项目。选择项目，进入团队的小世界。
      </p>
      <ProjectChoices projects={projects} onSelect={onSelect} />
      {!projects.length && (
        <p className="form-help">
          还没有分配给你的项目任务。可以从“项目与场景”选择已有项目，或新建项目。
        </p>
      )}
      <button className="secondary-button full-width" onClick={onCreate}>
        <Plus size={17} />
        新建项目
      </button>
    </div>
  );
}
