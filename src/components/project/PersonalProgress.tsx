import { BrandLogo } from "@/components/BrandLogo";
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
          <span>Task Completion</span>
          <strong>
            {progress.percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>Forest Plots</span>
          <strong>
            {memories.length}
            <small> plots</small>
          </strong>
        </div>
      </div>
      <h2>
        <BrandLogo />
      </h2>
      <p className="form-help">
        {tasks.length
          ? `Across ${new Set(tasks.map((t) => t.projectId)).size} projects · Completed effort ${progress.completed} / ${progress.total}`
          : "Complete tasks with deliverables to grow your forest."}
      </p>
      <p className="form-help">
        Select a plot to see its task, deliverables, and impact.
      </p>
      <p className="form-help">
        Each task grows one plot. Reopening or reassigning a task keeps its
        plot.
      </p>
    </div>
  );
}
