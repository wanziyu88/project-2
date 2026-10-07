import { Check, Buildings } from "@phosphor-icons/react";
import type { Workspace } from "@/types";
import {
  cityStages,
  CURRENT_USER_ID,
  personalProgress,
  personalTasks,
} from "@/utils/personalProgress";
export function PersonalProgress({ data }: { data: Workspace }) {
  const tasks = personalTasks(data),
    progress = personalProgress(data),
    stage = data.personalScenes?.[CURRENT_USER_ID]?.stage || 0;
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
          <span>城市已解锁阶段</span>
          <strong>
            {stage + 1}
            <small> / 8</small>
          </strong>
        </div>
      </div>
      <h2>
        <Buildings size={22} /> 我的城市
      </h2>
      <p className="form-help">
        {tasks.length
          ? `跨 ${new Set(tasks.map((t) => t.projectId)).size} 个项目 · 已完成权重 ${progress.completed} / ${progress.total}`
          : "还没有分配给你的任务。创建或领取一个项目任务，开始建设城市。"}
      </p>
      <ol className="world-stages">
        {cityStages.map((s, i) => (
          <li key={s} className={i <= stage ? "built" : ""}>
            <span>{i <= stage ? <Check size={12} /> : i + 1}</span>
            {s}
            {i === stage && <small>现在</small>}
          </li>
        ))}
      </ol>
      <p className="form-help">
        {stage === 7
          ? "城市已完工，已经建好的部分会一直保留。"
          : `提交本人任务成果，当前完成率达到 ${Math.ceil(((stage + 1) / 7) * 100)}% 时解锁下一阶段。`}
      </p>
      <p className="form-help">
        新增、重开或调整任务会改变完成率；已经建好的城市保留。筛选任务只改变列表，不改变城市进度。
      </p>
    </div>
  );
}
