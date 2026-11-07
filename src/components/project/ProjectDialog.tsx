import { useUnsavedChanges } from "@/utils/useUnsavedChanges";
import { lazy, Suspense, useState } from "react";
import { Tree, House, Waves } from "@phosphor-icons/react";
import type { SceneTemplate } from "@/types";
import { sceneConfig, sceneTemplates } from "@/scene/sceneConfig";
const TemplatePreview = lazy(() => import("@/scene/TemplatePreview"));
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
export function ProjectDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [team, setTeam] = useState("灵感发芽小队");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [template, setTemplate] = useState<SceneTemplate>("treehouse");
  const ui = useAppStore();
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(open && dirty);
  const requestClose = () => {
    if (!dirty || window.confirm("放弃未保存的项目内容？")) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && requestClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>一起，种下一个新想法</DialogTitle>
          <DialogDescription>
            创建项目，从一片空地开始建设你们的小世界。
          </DialogDescription>
        </DialogHeader>
        <form
          className="form-body"
          onChangeCapture={() => setDirty(true)}
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !team.trim()) return;
            const submittedDeadline = String(
              new FormData(e.currentTarget).get("deadline") || deadline,
            );
            if (!submittedDeadline) {
              toast.error("请选择目标完成日期");
              return;
            }
            try {
              const id = crypto.randomUUID();
              workspaceService.createProject({
                id,
                name: name.trim(),
                teamName: team.trim(),
                description,
                deadline: submittedDeadline,
                colors: {},
                sceneStage: 0,
                sceneTemplate: template,
              });
              ui.setProject(id);
              setDirty(false);
              setName("");
              setDescription("");
              onClose();
              toast.success("新项目已开启，添加第一个任务吧");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          <label>
            项目名称
            <input
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="给这个想法起个名字"
            />
          </label>
          <label>
            团队名称
            <input
              required
              value={team}
              onChange={(e) => setTeam(e.target.value)}
            />
          </label>
          <label>
            项目目标
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="我们希望一起实现什么？"
            />
          </label>
          <label>
            目标完成日期
            <input
              required
              type="date"
              name="deadline"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <fieldset>
            <legend>选择你们的小世界</legend>
            <div className="template-choices">
              {sceneTemplates.map((t) => {
                const Icon = { treehouse: Tree, dollhouse: House, pond: Waves }[
                  t
                ];
                return (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={template === t}
                    className={template === t ? "selected" : ""}
                    onClick={() => setTemplate(t)}
                  >
                    <Icon size={28} weight="duotone" />
                    <strong>{sceneConfig[t].name}</strong>
                    <small>{sceneConfig[t].english}</small>
                  </button>
                );
              })}
            </div>
          </fieldset>
          {open && (
            <Suspense
              fallback={<div className="template-preview">正在准备预览…</div>}
            >
              <TemplatePreview template={template} />
            </Suspense>
          )}
          <p className="form-help">
            场景选定后与项目绑定。
            {template === "dollhouse"
              ? "方寸之间由三位伙伴分别建设箱体、家具和细节。"
              : template === "treehouse"
                ? "枫眠谷由四位伙伴分别建设森林、木梯、木屋和林间日常。"
                : "椰风屿由五位伙伴分别建设房屋、沙滩、水域、棕榈树和细节。"}
          </p>
          <button className="primary-button full-width" type="submit">
            开启我们的项目
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
