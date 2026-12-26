import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Companion, Workspace } from "@/types";
import { companionOf, forestCompanion } from "@/utils/companion";
import {
  emptyCare,
  feedingCost,
  levels,
  localDay,
  palette,
  shapes,
} from "@/utils/companionConfig";
import { workspaceService } from "@/services/workspaceService";
import { useCompanionUI, type PetAction } from "@/store/useCompanionUI";

const PetPreview = lazy(() => import("@/scene/PetPreview"));
const tabs = ["Care", "Appearance"];
let lastFeed = -Infinity;

export function playPet(action: PetAction, own = true, memberId = "lin") {
  try {
    if (action === "pet" && own) workspaceService.petCompanion();
    if (action === "feed") {
      const now = performance.now();
      if (now - lastFeed < 1150) return;
      workspaceService.feedCompanion(true);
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
  onDirty,
}: {
  data: Workspace;
  active: boolean;
  onDirty?: (value: boolean) => void;
}) {
  const savedPet = companionOf(
    data,
    data.members.find((member) => member.id === "lin")!,
  );
  const pet = forestCompanion(savedPet);
  const [tab, setTab] = useState(0);
  const [draft, setDraft] = useState<Partial<Companion>>({});
  const [day, setDay] = useState(localDay);
  const [reminderDay, setReminderDay] = useState<string>();
  const preview = { ...pet, ...draft };
  const care = data.petCare ?? emptyCare();
  const level = levels.filter((value) => value <= care.xp).length - 1;
  const today = care.day === day;
  const needsPetting = !today || care.pets === 0;
  const editing = Object.keys(draft).length > 0;
  useEffect(() => {
    onDirty?.(active && editing);
  }, [active, editing, onDirty]);
  useEffect(() => {
    if (!active) {
      setDraft({});
      setReminderDay(undefined);
    }
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const refreshDay = () => setDay(localDay());
    refreshDay();
    const interval = window.setInterval(refreshDay, 30_000);
    document.addEventListener("visibilitychange", refreshDay);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshDay);
    };
  }, [active]);
  const feedRemaining = today ? 2 - care.feeds : 2;

  function save() {
    try {
      const { name, color, shape } = preview;
      workspaceService.saveCompanion("lin", { name, color, shape, accessory: "none" });
      setDraft({});
      toast.success("Appearance saved.");
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  return (
    <div className="pet-panel">
      <div className="segmented" aria-label="Companion settings">
        {tabs.map((label, index) => (
          <button
            key={label}
            className={tab === index ? "selected" : ""}
            aria-pressed={tab === index}
            onClick={() => {
              if (editing && !window.confirm("Discard unsaved changes?")) return;
              setDraft({});
              setTab(index);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {active && (
        <div className="pet-preview-hit">
          <Suspense fallback={<p>Loading companion…</p>}>
            <PetPreview pet={preview} active={active} onPet={() => playPet("pet")} />
          </Suspense>
          {needsPetting && (
            <button
              type="button"
              className="pet-care-reminder"
              aria-label="Read companion message"
              aria-expanded={reminderDay === day}
              onClick={() => setReminderDay(day)}
            >
              {reminderDay === day
                ? <span role="status">I missed you today!</span>
                : <span aria-hidden="true">···</span>}
            </button>
          )}
        </div>
      )}
      <div className="pet-caption">
        <strong>{preview.name}</strong>
      </div>
      {tab === 0 && (
        <section className="pet-care">
          <strong>
            Lv{level + 1} · {["New Friend", "Familiar", "Close", "In Sync", "Sidekick"][level]}
          </strong>
          <progress
            max={levels[level + 1] ?? 200}
            value={care.xp}
            aria-label="Bond progress"
          />
          <p>
            Points: {care.points}
          </p>
          <button
            className="primary-button"
            disabled={care.points < feedingCost || feedRemaining <= 0 || level === 4}
            onClick={() => playPet("feed")}
          >
            Feed · {feedingCost} pts
          </button>
        </section>
      )}
      {tab === 1 && (
        <form
          className="form-body pet-customize"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label>
            Companion Name
            <input
              required
              maxLength={16}
              value={preview.name}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </label>
          <fieldset aria-label="Shape">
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
            <legend>Companion Color</legend>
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
            ) && <small>Custom color</small>}
          </fieldset>
          <button
            className="primary-button"
            disabled={!editing || !preview.name.trim()}
          >
            Save Appearance
          </button>
          {editing && (
            <button type="button" onClick={() => setDraft({})}>
              Cancel Changes
            </button>
          )}
        </form>
      )}
    </div>
  );
}
