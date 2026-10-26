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
          <span>当前任务进度</span>
          <strong>
            {progress.percent}
            <small>%</small>
          </strong>
        </div>
        <div>
          <span>已建成阶段</span>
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
            {i === stage && <small>现在</small>}
          </li>
        ))}
      </ol>
      <p className="form-help">
        {stage === config.stages.length - 1
          ? "场景已建成，属于你们的成果会一直留在这里。"
          : `下一阶段在有效完成任务、进度达到 ${Math.ceil(((stage + 1) / (config.stages.length - 1)) * 100)}% 时解锁。新增任务不会拆回场景。`}
      </p>
      <div className="world-decoration">
        <h3>
          {unlocked ? "你的专属部分" : "装饰尚未解锁"} · {config.part}
        </h3>
        <p>
          {unlocked
            ? "选择颜色，留下你的创作痕迹。"
            : "完成自己的一项任务并提交成果后解锁。"}
          {stage < config.partStage
            ? ` 部件将在第 ${config.partStage + 1} 阶段出现。`
            : ""}
        </p>
        {unlocked ? (
          <div className="swatches">
            {["#82c6b8", "#efa3cb", "#b6bfdf", "#e2bf8d", "#91cfc7"].map(
              (c) => (
                <button
                  key={c}
                  style={{ background: c }}
                  aria-label={`构件颜色 ${c}`}
                  aria-pressed={(project.colors.lin || config.color) === c}
                  onClick={() => {
                    try {
                      workspaceService.customize(project.id, "lin", c);
                      toast.success("场景颜色已保存");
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
