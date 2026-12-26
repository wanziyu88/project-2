import { MODULES as BOX_MODULES } from "@/scene/boxhouse/boxHouseConfig";
import { projectMembers } from "@/utils/projectMembers";
import {
  FileText,
  DownloadSimple,
  ArrowSquareOut,
  Users,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import type { Task, Member, Project } from "@/types";
import { downloadFile } from "@/services/fileService";
import { MODULES } from "@/scene/island/islandConfig";
import { CABIN_MODULES, CABIN_COPY } from "@/scene/cabin/cabinState";
export function DeliverablesPage({
  tasks,
  members,
  projects,
}: {
  tasks: Task[];
  members: Member[];
  projects?: Project[];
}) {
  const entries = tasks.flatMap((t) =>
    t.deliverables.map((d) => ({ task: t, deliverable: d })),
  );
  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <h2>{projects ? "My Deliverables" : "Team Deliverables"}</h2>
          <p>
            {projects
              ? "Your submissions across all projects"
              : "Submissions for this project"}
          </p>
        </div>
        <span className="count">{entries.length}</span>
      </div>
      <div className="deliverables-grid">
        {entries.map(({ task, deliverable: d }) => (
          <article className="deliverable-card" key={d.id}>
            <div className="document-icon">
              <FileText size={30} weight="duotone" />
            </div>
            <h3>{d.name}</h3>
            <p>{task.title}</p>
            {projects && (
              <p className="form-help">
                {projects.find((p) => p.id === task.projectId)?.name}
              </p>
            )}
            {d.type === "text" ? (
              <blockquote>{d.content}</blockquote>
            ) : d.type === "link" ? (
              <a
                className="text-button"
                href={d.content}
                target="_blank"
                rel="noreferrer"
              >
                Open deliverable <ArrowSquareOut size={16} />
              </a>
            ) : (
              <button
                className="text-button"
                onClick={() =>
                  downloadFile(d.content, d.name).catch((e) =>
                    toast.error(e.message),
                  )
                }
              >
                Download deliverable <DownloadSimple size={16} />
              </button>
            )}
            <footer>
              <Avatar
                member={members.find((m) => m.id === task.assigneeId)!}
                small
              />
              <span>{members.find((m) => m.id === task.assigneeId)!.name}</span>
              <time>{new Date(d.createdAt).toLocaleDateString("en-US")}</time>
            </footer>
          </article>
        ))}
      </div>
      {!entries.length && (
        <div className="empty-state">
          <FileText size={36} />
          <h3>No deliverables yet</h3>
          <p>Submit a deliverable from Task Details.</p>
        </div>
      )}
    </section>
  );
}
export function MembersPage({
  tasks,
  members,
  project,
}: {
  tasks: Task[];
  members: Member[];
  project?: Project;
}) {
  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <h2>Members & Contributions</h2>
        </div>
        <Users size={24} />
      </div>
      <div className="members-grid">
        {projectMembers(project, members).map((m) => {
          const mine = tasks.filter((t) => t.assigneeId === m.id);
          return (
            <article className="member-card" key={m.id}>
              <Avatar member={m} />
              <h3>
                {m.name}
                {m.id === "lin" ? " · You" : ""}
              </h3>
              <p>{m.role}</p>
              {project &&
                (project.sceneTemplate || "treehouse") === "treehouse" && (
                  <p>
                    Assigned Module ·{" "}
                    {
                      CABIN_COPY[
                        CABIN_MODULES.find(
                          (id) =>
                            project.cabinConstruction?.owners[id] === m.id,
                        ) || "forest"
                      ].name
                    }
                  </p>
                )}
              {project?.sceneTemplate === "pond" && (
                <p>
                  Assigned Module ·{" "}
                  {MODULES.find(
                    (module) =>
                      project.islandConstruction?.owners[module.id] === m.id,
                  )?.name || "Unassigned"}
                </p>
              )}
              {project?.sceneTemplate === "dollhouse" && (
                <p>
                  Assigned Module ·{" "}
                  {BOX_MODULES.find(
                    (module) =>
                      project.boxHouseConstruction?.owners[module.id] === m.id,
                  )?.name || "Unassigned"}
                </p>
              )}
              <div className="member-stats">
                <span>
                  <strong>
                    {mine.filter((t) => t.status === "done").length}
                  </strong>
                  Tasks Completed
                </span>
                <span>
                  <strong>
                    {mine.reduce((n, t) => n + t.deliverables.length, 0)}
                  </strong>
                  Submitted Deliverables
                </span>
              </div>
              <div className="member-current">
                {mine.find((t) => t.status === "in_progress")?.title ||
                  "No active tasks"}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
