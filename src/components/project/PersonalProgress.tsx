import { Tree } from "@phosphor-icons/react";
import type { Workspace } from "@/types";
import { personalProgress, personalTasks } from "@/utils/personalProgress";
export function PersonalProgress({ data }: { data: Workspace }) {
  const tasks = personalTasks(data),
    progress = personalProgress(data),
    memories = data.forestMemories?.lin ?? [];
  return (
    <div className="world-progress">
      <div className="progress-summary">
        <div>
          <span>当前任务完成率</span>
          <strong>
            {progress.percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>已留下的森林记忆</span>
          <strong>
            {memories.length}
            <small> 块</small>
          </strong>
        </div>
      </div>
      <h2>
        <Tree size={22} />
        GridTogether
      </h2>
      <p className="form-help">
        {tasks.length
          ? `跨 ${new Set(tasks.map((t) => t.projectId)).size} 个项目 · 已完成权重 ${progress.completed} / ${progress.total}`
          : "完成本人任务并提交有效成果，就会长出第一块森林。"}
      </p>
      <p className="form-help">
        每项有效完成的任务对应一块固定的地块，点击可查看任务、完成记录与成果，并调整影响因子。
      </p>
      <p className="form-help">
        任务重开、转派或筛选不会移走已经留下的记忆；同一任务重复完成不会重复生成。
      </p>
    </div>
  );
}
