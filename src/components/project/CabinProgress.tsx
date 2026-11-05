import type { Member, Project, Task } from "@/types";
import {
  CABIN_MODULES,
  CABIN_NODES,
  CABIN_COPY,
  resolveCabin,
} from "@/scene/cabin/cabinState";
import { builtCabinProgress, memberCabinProgress } from "@/utils/cabinProgress";
import { progressOf } from "@/utils/progress";
export function CabinProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const built = builtCabinProgress(project),
    resolved = resolveCabin(built),
    completed = CABIN_MODULES.filter((id) => built[id] === 1).length;
  return (
    <div className="world-progress island-business-progress">
      <div className="progress-summary">
        <div>
          <span>当前团队任务</span>
          <strong>
            {progressOf(tasks, "treehouse").percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>已完成模块</span>
          <strong>
            {completed}
            <small> / 4</small>
          </strong>
        </div>
      </div>
      <h2>枫眠谷</h2>
      <p className="form-help">
        四位伙伴，分别建设森林、木梯、木屋与林间日常。
      </p>
      <div className="island-module-list">
        {CABIN_MODULES.map((id) => {
          const copy = CABIN_COPY[id],
            owner = project.cabinConstruction?.owners[id] || "",
            member = members.find((m) => m.id === owner),
            p = memberCabinProgress(tasks, project.id, owner);
          const index = CABIN_NODES.indexOf(
              built[id] as (typeof CABIN_NODES)[number],
            ),
            next = CABIN_NODES[index + 1];
          return (
            <article className="island-module-card" key={id} data-module={id}>
              <header>
                <h3>{copy.name}</h3>
                <span>
                  {member?.name || "待确认负责人"}
                  {owner === "lin" ? " · 我" : ""}
                </span>
              </header>
              <div className="island-module-caption">
                <span>
                  {p.total ? `本人本项目任务 ${p.percent}%` : "待分配任务"}
                </span>
                <b>
                  {resolved.waits[id]
                    ? "已解锁，待衔接"
                    : ["待建造", "开始建设", "主体成形", "已完成"][index]}
                </b>
              </div>
              <p>
                {resolved.waits[id] ? "已解锁" : "已建成"} ·{" "}
                {copy.states[index]}
              </p>
              {resolved.waits[id] && (
                <p className="form-help">
                  呈现等待：
                  {resolved.waits[id]
                    ?.replaceAll("0.3", "30%")
                    .replaceAll("0.6", "60%")}
                </p>
              )}
              <small>
                {!p.total
                  ? "添加任务后开始建设。"
                  : next !== undefined
                    ? p.node > built[id]
                      ? `任务比例已达标，下次有效成果提交后继续建设：${copy.states[CABIN_NODES.indexOf(p.node)]}`
                      : `达到 ${next * 100}%：${copy.states[index + 1]}`
                    : resolved.waits[id]
                      ? "该模块进度已完成，依赖就绪后呈现。"
                      : "该模块当前已完成，任务变化后按比例同步建设节点。"}
              </small>
              {p.node < built[id] && (
                <small className="island-history-note">
                  当前建设节点随任务范围同步更新。
                </small>
              )}
            </article>
          );
        })}
      </div>
      <p className="form-help">
        {completed === 4
          ? "枫眠谷已建成，属于你们的成果留在这里。"
          : "完成任务并提交成果，对应模块便会继续建设。"}
      </p>
    </div>
  );
}
