import { useEffect, useMemo, useState } from "react";
import { ListBullets } from "@phosphor-icons/react";
import OptionWheel from "@/components/option-wheel/OptionWheel";
import { memoryDate, type ForestMemory } from "@/scene/forest/forestState";

export function ForestMemoryWheel({
  records,
  hidden,
  onOpen,
}: {
  records: ForestMemory[];
  hidden: boolean;
  onOpen: (record: ForestMemory) => void;
}) {
  const defaultSelected = Math.min(2, records.length - 1);
  const [revealed, setRevealed] = useState(false);
  const items = useMemo(
    () => records.map((record) => record.taskTitle),
    [records],
  );
  const dates = useMemo(
    () =>
      records.map((record) => {
        const date = memoryDate(record);
        return record.dateSource === "deliverable" && record.completedAt
          ? `Submitted · ${date}`
          : date;
      }),
    [records],
  );

  useEffect(() => {
    if (hidden) setRevealed(false);
  }, [hidden]);

  return (
    <>
      {!hidden && (
        <button
          className="forest-memory-toggle"
          type="button"
          aria-expanded={revealed}
          aria-controls="forest-memory-records"
          aria-label={revealed ? "Hide task history" : "Open task history"}
          title="Task History"
          onClick={() => setRevealed((open) => !open)}
        >
          <ListBullets size={20} />
        </button>
      )}
      <section
        id="forest-memory-records"
        className="forest-memory-wheel"
        aria-label="Task History"
        hidden={hidden || !revealed}
      >
        <div className="forest-memory-wheel-track">
          <OptionWheel
            items={items}
            itemDetails={dates}
            defaultSelected={defaultSelected}
            textColor="#315451"
            activeColor="#00796f"
            side="left"
            fontSize={3.3}
            spacing={3.45}
            curve={0}
            tilt={0}
            blur={0}
            fade={0.16}
            smoothing={200}
            inset={48}
            loop={false}
            draggable={false}
            soundUrl={`${import.meta.env.BASE_URL}sounds/click-soft.wav`}
            soundVolume={0.5}
            onActivate={(index) => {
              const record = records[index];
              if (record) onOpen(record);
            }}
          />
        </div>
      </section>
    </>
  );
}
