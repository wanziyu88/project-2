import { useState } from "react";
import { Tree } from "@phosphor-icons/react";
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
  const ui = useAppStore();
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>一起，种下一个新想法</DialogTitle>
          <DialogDescription>
            创建项目，从一片空地开始建设你们的小世界。
          </DialogDescription>
        </DialogHeader>
        <form
          className="form-body"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !team.trim()) return;
            try {
              const id = crypto.randomUUID();
              workspaceService.createProject({
                id,
                name: name.trim(),
                teamName: team.trim(),
                description,
                deadline,
                colors: {},
                sceneStage: 0,
              });
              ui.setProject(id);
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
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <div className="template-option">
            <Tree size={32} weight="duotone" />
            <div>
              <strong>林间树屋 · Treehouse</strong>
              <p>从一片空地，到只属于你们的小小树屋</p>
            </div>
            <span>已选择</span>
          </div>
          <p className="form-help">
            本轮先体验树屋场景与 4
            位演示成员。玩偶之家、池塘和真实邀请将在后续接入。
          </p>
          <button className="primary-button full-width" type="submit">
            开启我们的项目
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
