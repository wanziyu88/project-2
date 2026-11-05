import type { Member, Project, Task } from "@/types";
import {
  MODULES,
  NODES,
  resolveProgress,
} from "@/scene/boxhouse/boxHouseConfig";
import {
  builtBoxHouseProgress,
  memberBoxHouseProgress,
} from "@/utils/boxHouseProgress";
import { progressOf } from "@/utils/progress";

const stageDescriptions = Object.fromEntries(
  MODULES.map((m) => [m.id, m.stages]),
) as Record<(typeof MODULES)[number]["id"], string[]>;
const NODE_NAMES = ["待建造", "框架成形", "主体成形", "已完成"];
export function BoxHouseProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const built = builtBoxHouseProgress(project);
  const completed = MODULES.filter((m) => built[m.id] === 1).length;
  return (
    <div className="world-progress island-business-progress">
      <div className="progress-summary">
        <div>
          <span>当前团队任务</span>
          <strong>
            {progressOf(tasks, "dollhouse").percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>已完成模块</span>
          <strong>
            {completed}
            <small> / 3</small>
          </strong>
        </div>
      </div>
      <h2>方寸之间</h2>
      <p className="form-help">三位伙伴，分别建设箱体、家具与生活细节。</p>
      <div className="island-module-list">
        {MODULES.map((module) => {
          const owner = project.boxHouseConstruction?.owners[module.id] || "";
          const member = members.find((m) => m.id === owner);
          const progress = memberBoxHouseProgress(tasks, project.id, owner);
          const index = NODES.indexOf(
            built[module.id] as (typeof NODES)[number],
          );
          const next = NODES[index + 1];
          return (
            <article
              className="island-module-card"
              key={module.id}
              data-module={module.id}
            >
              <header>
                <h3>{module.name}</h3>
                <span>
                  {member?.name || "待确认负责人"}
                  {owner === "lin" ? " · 我" : ""}
                </span>
              </header>
              <div className="island-module-caption">
                <span>
                  {progress.total
                    ? `本人本项目任务 ${progress.percent}%`
                    : "待分配任务"}
                </span>
                <b>{NODE_NAMES[index]}</b>
              </div>
              <p>已建成 · {stageDescriptions[module.id][index]}</p>
              <small>
                {!progress.total
                  ? "添加任务后开始建设。"
                  : next !== undefined
                    ? progress.node > built[module.id]
                      ? `任务比例已达标，下次有效成果提交后继续建设：${stageDescriptions[module.id][NODES.indexOf(progress.node)]}`
                      : `达到 ${next * 100}%：${stageDescriptions[module.id][index + 1]}`
                    : "该模块当前已完成，任务变化后按比例同步建设节点。"}
              </small>
              {progress.node < built[module.id] && (
                <small className="island-history-note">
                  当前建设节点随任务范围同步更新。
                </small>
              )}
            </article>
          );
        })}
      </div>
      {resolveProgress(built).waiting.map((message) => (
        <p className="form-help" key={message}>
          {message.replaceAll("0.3", "30%").replaceAll("0.6", "60%")}
        </p>
      ))}
      <p className="form-help">
        {completed === 3
          ? "方寸之间已建成，属于你们的成果留在这里。"
          : "完成任务并提交成果，对应模块便会继续建设。"}
      </p>
    </div>
  );
}
