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
            一起建设中
          </span>
          <h2>我们的林间小屋</h2>
          <p>每完成一个任务，这里就多一份属于我们的印记。</p>
        </div>
        <button
          className="secondary-button"
          onClick={() => setCustomize(!customize)}
        >
          <PaintBrush size={16} />
          装饰小屋
        </button>
      </div>
      <Suspense
        fallback={
          <div className="scene-loading">
            <Tree size={38} />
            <span>正在走进我们的小世界…</span>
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
              {unlocked ? "你的专属部分 · 树屋屋顶" : "屋顶装饰尚未解锁"}
            </strong>
            <p>
              {unlocked
                ? "挑一个喜欢的颜色，留下你的创作痕迹。"
                : "完成自己的一项任务并提交成果，即可解锁。"}
              {project.sceneStage < 4 && unlocked
                ? " 屋顶将在外观阶段出现。"
                : ""}
            </p>
          </div>
          {unlocked ? (
            <div className="swatches">
              {["#719481", "#c58b70", "#859abd", "#c2a268", "#9f8eae"].map(
                (color) => (
                  <button
                    key={color}
                    aria-label={`屋顶颜色 ${color}`}
                    style={{ background: color }}
                    onClick={() => {
                      try {
                        workspaceService.customize(project.id, "lin", color);
                        toast.success("屋顶颜色已保存");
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
            <span>阶段 {project.sceneStage + 1} / 8</span>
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
              ? "所有任务都留下了成果，这是我们一起完成的作品。"
              : `下一站：${stages[project.sceneStage + 1]} · 达到 ${Math.ceil(((project.sceneStage + 1) / 7) * 100)}% 项目进度解锁`}
          </p>
        </div>
        {!full && (
          <button
            className="icon-button"
            aria-label="查看完整场景"
            onClick={() => ui.setView("scene")}
          >
            <ArrowUpRight size={20} />
          </button>
        )}
      </div>
    </section>
  );
}
