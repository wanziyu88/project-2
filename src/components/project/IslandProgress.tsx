import type { Member, Project, Task } from "@/types";
import { MODULES, NODE_NAMES } from "@/scene/island/islandConfig";
import {
  sceneTaskProgress,
  sceneModuleProgress,
} from "@/utils/sceneTaskProgress";

export function IslandProgress({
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
            <small> / 5</small>
          </strong>
        </div>
      </div>
      <h2>Palm Isle</h2>
      <p className="form-help">
        Modules · House, beach, water, palms, and details
      </p>
      <div className="island-module-list">
        {MODULES.map((module) => {
          const owner = project.islandConstruction?.owners[module.id] || "";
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
        {completed === 5
          ? "Palm Isle is complete."
          : "Completing tasks reveals color in each assigned module."}
      </p>
    </div>
  );
}
