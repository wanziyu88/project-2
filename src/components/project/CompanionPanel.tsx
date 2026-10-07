import { lazy, Suspense, useState } from "react";
import {
  Heart,
  Cookie,
  HandWaving,
  Confetti,
  LockSimple,
  Check,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import type { Accessory, Workspace } from "@/types";
import { companionOf } from "@/utils/companion";
import { workspaceService } from "@/services/workspaceService";
import { useCompanionUI, type PetAction } from "@/store/useCompanionUI";
const PetPreview = lazy(() => import("@/scene/PetPreview"));
export function CompanionPanel({
  data,
  active,
  engineer = false,
}: {
  data: Workspace;
  active: boolean;
  engineer?: boolean;
}) {
  const pet = companionOf(
    data,
    data.members.find((m) => m.id === "lin")!,
  );
  const [name, setName] = useState(pet.name),
    [color, setColor] = useState(pet.color),
    [accessory, setAccessory] = useState<Accessory>(pet.accessory),
    [message, setMessage] = useState("轻轻打个招呼吧，精灵一直在这里。");
  const count = pet.completedTaskIds.length,
    play = useCompanionUI((s) => s.play);
  function interact(action: PetAction) {
    try {
      if (action === "pet") workspaceService.petCompanion();
      play(action);
      setMessage(
        {
          pet: "好喜欢这样陪着你！已解锁挥手动作。",
          feed: "收到一份小点心，谢谢你。",
          wave: "嗨，今天也一起加油！",
          celebrate: "每一份努力，都值得庆祝。",
        }[action],
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <div className="pet-panel">
      {active && (
        <Suspense fallback={<div className="pet-preview">正在唤醒精灵…</div>}>
          <PetPreview
            pet={{ ...pet, name, color, accessory }}
            active={active}
            engineer={engineer}
          />
        </Suspense>
      )}
      <div className="pet-caption">
        <strong>{name || pet.name}</strong>
        <span>林小满的陪伴精灵</span>
      </div>
      <p className="pet-message" role="status">
        {message}
      </p>
      <div className="pet-actions">
        {(
          [
            { action: "pet", label: "抚摸", Icon: Heart, locked: false },
            { action: "feed", label: "喂食", Icon: Cookie, locked: false },
            {
              action: "wave",
              label: "挥手",
              Icon: HandWaving,
              locked: !pet.petted,
            },
            {
              action: "celebrate",
              label: "庆祝",
              Icon: Confetti,
              locked: count < 6,
            },
          ] as const
        ).map(({ action, label, Icon, locked }) => (
          <button
            key={action}
            disabled={locked}
            title={
              locked
                ? action === "wave"
                  ? "首次抚摸后解锁"
                  : "提交 6 项不同任务成果后解锁"
                : label
            }
            onClick={() => interact(action)}
          >
            <Icon size={22} />
            <span>{label}</span>
            {locked && <LockSimple size={12} />}
          </button>
        ))}
      </div>
      <form
        className="form-body pet-customize"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            workspaceService.saveCompanion("lin", { name, color, accessory });
            toast.success("精灵装扮已保存");
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      >
        <label>
          精灵昵称
          <input
            maxLength={16}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <fieldset>
          <legend>身体颜色</legend>
          <div className="swatches">
            {["#4fd2c5", "#9fe2db", "#f19fcf", "#b5bce4", "#edc789"].map(
              (c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={`精灵颜色 ${c}`}
                  aria-pressed={color === c}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                >
                  {color === c && <Check size={18} />}
                </button>
              ),
            )}
          </div>
        </fieldset>
        <fieldset>
          <legend>小小配件</legend>
          {engineer && (
            <p className="form-help">
              在个人城市戴工程帽，以下配件会在团队场景中使用。
            </p>
          )}
          <div className="accessory-options">
            {(
              [
                { id: "hat", label: "魔法帽" },
                { id: "ears", label: "猫耳" },
                { id: "halo", label: "光环" },
              ] as const
            ).map((a) => (
              <button
                type="button"
                key={a.id}
                disabled={a.id === "halo" && count < 3}
                aria-pressed={accessory === a.id}
                className={accessory === a.id ? "selected" : ""}
                onClick={() => setAccessory(a.id)}
              >
                {a.label}
                {a.id === "halo" && count < 3 && <LockSimple size={13} />}
              </button>
            ))}
          </div>
        </fieldset>
        <button className="primary-button" type="submit">
          保存装扮
        </button>
      </form>
      <div className="pet-growth">
        <h2>一起成长</h2>
        <p>已留下 {count} 项不同任务的成果</p>
        <ul>
          <li>{pet.petted ? "已解锁" : "首次抚摸"} · 挥手</li>
          <li>{count >= 3 ? "已解锁" : `${count} / 3 项成果`} · 天使光环</li>
          <li>{count >= 6 ? "已解锁" : `${count} / 6 项成果`} · 庆祝动作</li>
        </ul>
        <p>随时来玩，不签到，也不会因离开而掉级。</p>
      </div>
    </div>
  );
}
