import type { Member, Project, Task } from "@/types";
import { MODULES } from "@/scene/boxhouse/boxHouseConfig";
import {
  sceneTaskProgress,
  sceneModuleProgress,
} from "@/utils/sceneTaskProgress";

export function BoxHouseProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const built = sceneModuleProgress(project, tasks);
  const completed = MODULES.filter((m) => built[m.id] === 1).length;
  return (
    <div className="world-progress island-business-progress">
      <div className="progress-summary">
        <div>
          <span>Team Task Progress</span>
          <strong>
            {sceneTaskProgress(tasks).percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>Modules Complete</span>
          <strong>
            {completed}
            <small> / 3</small>
          </strong>
        </div>
      </div>
      <h2>Pocket House</h2>
      <p className="form-help">Modules · Case, furniture, and details</p>
      <div className="island-module-list">
        {MODULES.map((module) => {
          const owner = project.boxHouseConstruction?.owners[module.id] || "";
          const member = members.find((m) => m.id === owner);
          const progress = sceneTaskProgress(
            tasks.filter(
              (task) =>
                task.projectId === project.id && task.assigneeId === owner,
            ),
          );
          return (
            <article
              className="island-module-card"
              key={module.id}
              data-module={module.id}
            >
              <header>
                <h3>{module.name}</h3>
                <span>
                  {member?.name || "Unassigned"}
                  {owner === "lin" ? " · You" : ""}
                </span>
              </header>
              <div className="island-module-caption">
                <span>
                  {progress.total
                    ? `Task progress ${progress.percent}%`
                    : "No assigned tasks"}
                </span>
                <b>
                  {progress.ratio === 1
                    ? "Complete"
                    : progress.ratio > 0
                      ? "Partially colored"
                      : "White model"}
                </b>
              </div>
            </article>
          );
        })}
      </div>

      <p className="form-help">
        {completed === 3
          ? "Pocket House is complete."
          : "Completing tasks reveals color in each assigned module."}
      </p>
    </div>
  );
}
