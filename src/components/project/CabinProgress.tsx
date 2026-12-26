import type { Member, Project, Task } from "@/types";
import { CABIN_MODULES, CABIN_COPY } from "@/scene/cabin/cabinState";
import {
  sceneTaskProgress,
  sceneModuleProgress,
} from "@/utils/sceneTaskProgress";
export function CabinProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const built = sceneModuleProgress(project, tasks),
    completed = CABIN_MODULES.filter((id) => built[id] === 1).length;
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
            <small> / 4</small>
          </strong>
        </div>
      </div>
      <h2>Maple Hollow</h2>
      <p className="form-help">Modules · Forest, stairs, cabin, and details</p>
      <div className="island-module-list">
        {CABIN_MODULES.map((id) => {
          const copy = CABIN_COPY[id],
            owner = project.cabinConstruction?.owners[id] || "",
            member = members.find((m) => m.id === owner),
            p = sceneTaskProgress(
              tasks.filter(
                (task) =>
                  task.projectId === project.id && task.assigneeId === owner,
              ),
            );
          return (
            <article className="island-module-card" key={id} data-module={id}>
              <header>
                <h3>{copy.name}</h3>
                <span>
                  {member?.name || "Unassigned"}
                  {owner === "lin" ? " · You" : ""}
                </span>
              </header>
              <div className="island-module-caption">
                <span>
                  {p.total
                    ? `Task progress ${p.percent}%`
                    : "No assigned tasks"}
                </span>
                <b>
                  {p.ratio === 1
                    ? "Complete"
                    : p.ratio > 0
                      ? "Partially colored"
                      : "White model"}
                </b>
              </div>
            </article>
          );
        })}
      </div>
      <p className="form-help">
        {completed === 4
          ? "Maple Hollow is complete."
          : "Completing tasks reveals color in each assigned module."}
      </p>
    </div>
  );
}
