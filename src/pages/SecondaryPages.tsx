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
          <h2>{projects ? "我的成果收藏" : "每一份成果，都值得被看见"}</h2>
          <p>
            {projects
              ? "来自各团队项目中由你负责的任务。"
              : "一起积累的想法、设计和作品。"}
          </p>
        </div>
        <span className="count">{entries.length} 份成果</span>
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
                打开成果链接 <ArrowSquareOut size={16} />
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
                下载成果 <DownloadSimple size={16} />
              </button>
            )}
            <footer>
              <Avatar
                member={members.find((m) => m.id === task.assigneeId)!}
                small
              />
              <span>{members.find((m) => m.id === task.assigneeId)!.name}</span>
              <time>{new Date(d.createdAt).toLocaleDateString("zh-CN")}</time>
            </footer>
          </article>
        ))}
      </div>
      {!entries.length && (
        <div className="empty-state">
          <FileText size={36} />
          <h3>第一个成果，等你来分享</h3>
          <p>打开任务并提交成果，它就会出现在这里。</p>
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
          <h2>不同的我们，一起创造</h2>
          <p>每个人都有自己的节奏，每份贡献都很重要。</p>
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
                {m.id === "lin" ? " · 我" : ""}
              </h3>
              <p>{m.role}</p>
              {project &&
                (project.sceneTemplate || "treehouse") === "treehouse" && (
                  <p>
                    负责建设 ·{" "}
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
                  负责建设 ·{" "}
                  {MODULES.find(
                    (module) =>
                      project.islandConstruction?.owners[module.id] === m.id,
                  )?.name || "待确认"}
                </p>
              )}
              {project?.sceneTemplate === "dollhouse" && (
                <p>
                  负责建设 ·{" "}
                  {BOX_MODULES.find(
                    (module) =>
                      project.boxHouseConstruction?.owners[module.id] === m.id,
                  )?.name || "待确认"}
                </p>
              )}
              <div className="member-stats">
                <span>
                  <strong>
                    {mine.filter((t) => t.status === "done").length}
                  </strong>
                  已完成任务
                </span>
                <span>
                  <strong>
                    {mine.reduce((n, t) => n + t.deliverables.length, 0)}
                  </strong>
                  已分享成果
                </span>
              </div>
              <div className="member-current">
                {mine.find((t) => t.status === "in_progress")?.title ||
                  "暂时没有进行中的任务"}
              </div>
            </article>
          );
        })}
      </div>
      <div className="info-note">
        当前为本地演示，以上为示例成员。真实团队邀请和多人同步将在接入 Supabase
        后开放。
      </div>
    </section>
  );
}
