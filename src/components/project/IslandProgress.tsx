import type { Member, Project, Task } from "@/types";
import { MODULES, NODES, NODE_NAMES } from "@/scene/island/islandConfig";
import {
  builtIslandProgress,
  memberIslandProgress,
} from "@/utils/islandProgress";
import { progressOf } from "@/utils/progress";

const stageDescriptions = {
  water: ["海岸基线", "水体与划水", "三种鱼与海龟", "八个海洋生物"],
  beach: ["连续地形", "完整沙床", "沙岸踏石", "细沙与贝壳"],
  house: ["建造位置", "地基与柱体", "墙体与屋顶", "门窗与露台"],
  palms: ["种植点", "两株树干", "树冠展开", "三株椰树"],
  details: ["基础石块", "石组与植物", "云层与毛巾", "栈桥与点缀"],
};
export function IslandProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const built = builtIslandProgress(project);
  const completed = MODULES.filter((m) => built[m.id] === 1).length;
  return (
    <div className="world-progress island-business-progress">
      <div className="progress-summary">
        <div>
          <span>当前团队任务</span>
          <strong>
            {progressOf(tasks, "pond").percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>已完成模块</span>
          <strong>
            {completed}
            <small> / 5</small>
          </strong>
        </div>
      </div>
      <h2>椰风屿</h2>
      <p className="form-help">五位伙伴，各自的成果汇成一座小岛。</p>
      <div className="island-module-list">
        {MODULES.map((module) => {
          const owner = project.islandConstruction?.owners[module.id] || "";
          const member = members.find((m) => m.id === owner);
          const progress = memberIslandProgress(tasks, project.id, owner);
          const index = NODES.indexOf(built[module.id]);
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
      <p className="form-help">
        {completed === 5
          ? "椰风屿已建成，属于你们的成果留在这里。"
          : "完成任务并提交成果，对应模块便会继续建设。"}
      </p>
    </div>
  );
}
