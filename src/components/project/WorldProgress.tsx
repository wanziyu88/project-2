import { BoxHouseProgress } from "./BoxHouseProgress";
import { CabinProgress } from "./CabinProgress";
import { Check, LockSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { Project, Task, Member } from "@/types";
import { IslandProgress } from "./IslandProgress";
import { sceneConfig } from "@/scene/sceneConfig";
import { progressOf } from "@/utils/progress";
import { workspaceService } from "@/services/workspaceService";
export function WorldProgress({
  project,
  tasks,
  members,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
}) {
  const config = sceneConfig[project.sceneTemplate || "treehouse"],
    progress = progressOf(tasks, project.sceneTemplate),
    stage = project.sceneStage;
  const unlocked = tasks.some(
    (t) =>
      t.assigneeId === "lin" && t.status === "done" && t.deliverables.length,
  );
  if (project.sceneTemplate === "dollhouse")
    return (
      <BoxHouseProgress project={project} tasks={tasks} members={members} />
    );
  if ((project.sceneTemplate || "treehouse") === "treehouse")
    return <CabinProgress project={project} tasks={tasks} members={members} />;
  if (project.sceneTemplate === "pond")
    return <IslandProgress project={project} tasks={tasks} members={members} />;
  return (
    <div className="world-progress">
      <div className="progress-summary">
        <div>
          <span>Task Progress</span>
          <strong>
            {progress.percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>Build Stage</span>
          <strong>
            {stage + 1}
            <small> / {config.stages.length}</small>
          </strong>
        </div>
      </div>
      <h2>{config.name}</h2>
      <ol className="world-stages">
        {config.stages.map((s, i) => (
          <li key={s} className={i <= stage ? "built" : ""}>
            <span>{i <= stage ? <Check size={12} /> : i + 1}</span>
            {s}
            {i === stage && <small>Current Stage</small>}
          </li>
        ))}
      </ol>
      <p className="form-help">
        {stage === config.stages.length - 1
          ? "Scene complete."
          : `Unlock the next stage at ${Math.ceil(((stage + 1) / (config.stages.length - 1)) * 100)}% progress. New tasks don't reset unlocked stages.`}
      </p>
      <div className="world-decoration">
        <h3>
          {unlocked ? "Your Scene Part" : "Customization locked"} ·{" "}
          {config.part}
        </h3>
        <p>
          {unlocked
            ? "Choose a color."
            : "Complete an assigned task with a deliverable to unlock."}
          {stage < config.partStage
            ? ` Your part appears at stage ${config.partStage + 1}.`
            : ""}
        </p>
        {unlocked ? (
          <div className="swatches">
            {["#82c6b8", "#efa3cb", "#b6bfdf", "#e2bf8d", "#91cfc7"].map(
              (c) => (
                <button
                  key={c}
                  style={{ background: c }}
                  aria-label={`Part color ${c}`}
                  aria-pressed={(project.colors.lin || config.color) === c}
                  onClick={() => {
                    try {
                      workspaceService.customize(project.id, "lin", c);
                      toast.success("Scene color saved.");
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                >
                  {(project.colors.lin || config.color) === c && (
                    <Check size={16} />
                  )}
                </button>
              ),
            )}
          </div>
        ) : (
          <LockSimple size={20} />
        )}
      </div>
    </div>
  );
}
