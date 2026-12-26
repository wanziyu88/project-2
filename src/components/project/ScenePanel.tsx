import { lazy, Suspense, useState } from "react";
import {
  ArrowUpRight,
  Check,
  LockSimple,
  PaintBrush,
  Tree,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { Project, Member, Task } from "@/types";
import { stages } from "@/utils/progress";
import { workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
const SceneCanvas = lazy(() => import("@/scene/SceneCanvas"));
export function ScenePanel({
  project,
  tasks,
  members,
  full = false,
}: {
  project: Project;
  tasks: Task[];
  members: Member[];
  full?: boolean;
}) {
  const [customize, setCustomize] = useState(false);
  const ui = useAppStore();
  const unlocked = tasks.some(
    (t) =>
      t.assigneeId === "lin" &&
      t.status === "done" &&
      t.deliverables.length > 0,
  );
  return (
    <section className={`scene-panel ${full ? "scene-full" : ""}`}>
      <div className="scene-top">
        <div>
          <span className="eyebrow">
            <span className="live-dot" />
            Build Progress
          </span>
          <h2>Woodland Cabin</h2>
          <p>Complete tasks with deliverables to build the scene.</p>
        </div>
        <button
          className="secondary-button"
          onClick={() => setCustomize(!customize)}
        >
          <PaintBrush size={16} />
          Customize Cabin
        </button>
      </div>
      <Suspense
        fallback={
          <div className="scene-loading">
            <Tree size={38} />
            <span>Loading scene…</span>
          </div>
        }
      >
        <SceneCanvas
          stage={project.sceneStage}
          colors={project.colors}
          members={members}
          tasks={tasks}
        />
      </Suspense>
      {customize && (
        <div className="customize-panel">
          <div>
            <strong>
              {unlocked ? "Your Scene Part · Treehouse Roof" : "Roof customization locked"}
            </strong>
            <p>
              {unlocked
                ? "Choose a roof color."
                : "Complete one of your assigned tasks with a deliverable to unlock."}
              {project.sceneStage < 4 && unlocked
                ? " The roof appears at the Exterior stage."
                : ""}
            </p>
          </div>
          {unlocked ? (
            <div className="swatches">
              {["#719481", "#c58b70", "#859abd", "#c2a268", "#9f8eae"].map(
                (color) => (
                  <button
                    key={color}
                    aria-label={`Roof color ${color}`}
                    style={{ background: color }}
                    onClick={() => {
                      try {
                        workspaceService.customize(project.id, "lin", color);
                        toast.success("Roof color saved.");
                      } catch (e) {
                        toast.error((e as Error).message);
                      }
                    }}
                  >
                    {(project.colors.lin || "#719481") === color && (
                      <Check size={16} />
                    )}
                  </button>
                ),
              )}
            </div>
          ) : (
            <LockSimple size={22} />
          )}
        </div>
      )}
      <div className="scene-progress">
        <div className="stage-icon">
          <Tree size={24} weight="duotone" />
        </div>
        <div className="stage-details">
          <div>
            <strong>{stages[project.sceneStage]}</strong>
            <span>Stage {project.sceneStage + 1} of 8</span>
          </div>
          <div className="stage-track">
            {stages.map((s, i) => (
              <span
                key={s}
                title={s}
                className={i <= project.sceneStage ? "filled" : ""}
              />
            ))}
          </div>
          <p>
            {project.sceneStage === 7
              ? "Scene complete."
              : `Next: ${stages[project.sceneStage + 1]} · Unlocks at ${Math.ceil(((project.sceneStage + 1) / 7) * 100)}% progress`}
          </p>
        </div>
        {!full && (
          <button
            className="icon-button"
            aria-label="View Full Scene"
            onClick={() => ui.setView("scene")}
          >
            <ArrowUpRight size={20} />
          </button>
        )}
      </div>
    </section>
  );
}
