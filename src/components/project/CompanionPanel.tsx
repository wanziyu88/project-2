import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Companion, Workspace } from "@/types";
import { companionOf, forestCompanion } from "@/utils/companion";
import {
  emptyCare,
  levels,
  localDay,
  palette,
  shapes,
} from "@/utils/companionConfig";
import { workspaceService } from "@/services/workspaceService";
import { useCompanionUI, type PetAction } from "@/store/useCompanionUI";

const PetPreview = lazy(() => import("@/scene/PetPreview"));
const tabs = ["精灵养成", "名字与形态", "更换装扮"];
let lastFeed = -Infinity;

export function playPet(action: PetAction, own = true, memberId = "lin") {
  try {
    if (action === "pet" && own) workspaceService.petCompanion();
    if (action === "feed") {
      const now = performance.now();
      if (now - lastFeed < 1150) return;
      workspaceService.feedCompanion();
      lastFeed = now;
    }
    useCompanionUI.getState().play(action, memberId);
  } catch (error) {
    toast.error((error as Error).message);
  }
}

export function CompanionPanel({
  data,
  active,
  onPersonal,
  onDirty,
  onMessages,
}: {
  data: Workspace;
  active: boolean;
  onPersonal?: () => void;
  onDirty?: (value: boolean) => void;
  onMessages?: () => void;
}) {
  const savedPet = companionOf(
    data,
    data.members.find((member) => member.id === "lin")!,
  );
  const pet = onPersonal ? savedPet : forestCompanion(savedPet);
  const [tab, setTab] = useState(0);
  const [draft, setDraft] = useState<Partial<Companion>>({});
  const [quantity, setQuantity] = useState(1);
  const [confirmFood, setConfirmFood] = useState(false);
  const preview = { ...pet, ...draft };
  const care = data.petCare ?? emptyCare();
  const level = levels.filter((value) => value <= care.xp).length - 1;
  const today = care.day === localDay();
  const editing = Object.keys(draft).length > 0;
  useEffect(() => {
    onDirty?.(active && editing);
  }, [active, editing, onDirty]);
  useEffect(() => {
    if (!active) {
      setDraft({});
      setConfirmFood(false);
    }
  }, [active]);
  const feedRemaining = today ? 2 - care.feeds : 2;

  function save() {
    try {
      const { name, color, shape, accessory } = preview;
      workspaceService.saveCompanion("lin", { name, color, shape, accessory });
      setDraft({});
      toast.success("精灵外观已保存");
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  if (onPersonal)
    return (
      <div className="pet-panel">
        <strong>{pet.name}</strong>
        <button className="primary-button" onClick={onPersonal}>
          回个人森林管理精灵
        </button>
        <button className="ghost-button" onClick={onMessages}>
          团队留言
        </button>
      </div>
    );

  return (
    <div className="pet-panel">
      <div className="segmented" aria-label="精灵管理">
        {tabs.map((label, index) => (
          <button
            key={label}
            className={tab === index ? "selected" : ""}
            aria-pressed={tab === index}
            onClick={() => {
              if (editing && !window.confirm("放弃未保存的更改？")) return;
              setDraft({});
              setTab(index);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {active && (
        <div className="pet-preview-hit" onDoubleClick={() => playPet("pet")}>
          <Suspense fallback={<p>正在唤醒精灵…</p>}>
            <PetPreview pet={preview} active={active} jelly />
          </Suspense>
        </div>
      )}
      <div className="pet-caption">
        <strong>{preview.name}</strong>
        <span>林小满的陪伴精灵</span>
      </div>
      {tab === 0 && (
        <section className="pet-care">
          <strong>
            Lv{level + 1} · {["初识", "熟悉", "亲近", "默契", "相伴"][level]}
          </strong>
          <progress
            max={levels[level + 1] ?? 200}
            value={care.xp}
            aria-label="亲密度"
          />
          <p>
            亲密度 {care.xp} ·{" "}
            {level === 4
              ? "已满级"
              : `距下一级还差 ${levels[level + 1] - care.xp}`}
          </p>
          <p>
            积分 {care.points} · 点心 {care.food} 份
          </p>
          <p>
            {today && care.pets
              ? "今天已获得抚摸奖励"
              : "今天首次抚摸可得 5 亲密度"}{" "}
            · 可喂食 {feedRemaining} 次
          </p>
          <div className="pet-actions">
            <button onClick={() => playPet("pet")}>抚摸</button>
            <button
              disabled={!care.food || !feedRemaining || level === 4}
              onClick={() => playPet("feed")}
            >
              喂食
            </button>
            <button disabled={!pet.petted} onClick={() => playPet("wave")}>
              挥手
            </button>
            <button
              disabled={pet.completedTaskIds.length < 6}
              onClick={() => playPet("celebrate")}
            >
              庆祝
            </button>
          </div>
          <label>
            兑换点心{" "}
            <select
              value={quantity}
              onChange={(event) => {
                setQuantity(Number(event.target.value));
                setConfirmFood(false);
              }}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} 份
                </option>
              ))}
            </select>
          </label>
          <button
            className="primary-button"
            disabled={care.points < quantity * 10}
            onClick={() => {
              if (!confirmFood) {
                setConfirmFood(true);
                return;
              }
              try {
                workspaceService.redeemFood(quantity);
                setConfirmFood(false);
              } catch (error) {
                toast.error((error as Error).message);
              }
            }}
          >
            {confirmFood
              ? `确认花费 ${quantity * 10} 积分`
              : `兑换 · ${quantity * 10} 积分`}
          </button>
          {confirmFood && (
            <button onClick={() => setConfirmFood(false)}>取消</button>
          )}
          <small>
            每累计 10 分钟有效使用时间获得 5 积分，每日最多 30 积分。
          </small>
        </section>
      )}
      {tab !== 0 && (
        <form
          className="form-body pet-customize"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          {tab === 1 ? (
            <>
              <label>
                精灵昵称
                <input
                  required
                  maxLength={16}
                  value={preview.name}
                  onChange={(event) =>
                    setDraft({ ...draft, name: event.target.value })
                  }
                />
              </label>
              <fieldset>
                <legend>形态</legend>
                <div className="pet-shapes">
                  {shapes.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={(preview.shape ?? "round") === id}
                      onClick={() => setDraft({ ...draft, shape: id })}
                    >
                      <i
                        aria-hidden="true"
                        className={`pet-shape-icon shape-${id}`}
                      />
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>身体颜色</legend>
                <div className="swatches">
                  {palette.map(([label, color]) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={label}
                      aria-pressed={preview.color.toLowerCase() === color}
                      title={label}
                      style={{ background: color }}
                      onClick={() => setDraft({ ...draft, color })}
                    >
                      {preview.color.toLowerCase() === color && "✓"}
                    </button>
                  ))}
                </div>
                {!palette.some(
                  ([, color]) => color === preview.color.toLowerCase(),
                ) && <small>当前自定义色</small>}
              </fieldset>
            </>
          ) : (
            <fieldset>
              <legend>小小配件</legend>
              <div className="accessory-options">
                {(
                  [
                    ["none", "无配件"],
                    ["hat", "魔法帽"],
                    ["ears", "猫耳"],
                    ["halo", "光环"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={preview.accessory === id}
                    className={preview.accessory === id ? "selected" : ""}
                    disabled={id === "halo" && pet.completedTaskIds.length < 3}
                    onClick={() => setDraft({ ...draft, accessory: id })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <small>提交 3 项不同任务的成果后解锁光环。</small>
            </fieldset>
          )}
          <button
            className="primary-button"
            disabled={!editing || !preview.name.trim()}
          >
            {tab === 1 ? "保存外观" : "保存装扮"}
          </button>
          {editing && (
            <button type="button" onClick={() => setDraft({})}>
              取消更改
            </button>
          )}
        </form>
      )}
    </div>
  );
}
