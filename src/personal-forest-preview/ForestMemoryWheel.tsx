import { useEffect, useMemo, useRef, useState } from "react";
import OptionWheel from "@/components/option-wheel/OptionWheel";
import type { ForestMemory } from "@/scene/forest/forestState";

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
  const [index, setIndex] = useState(defaultSelected);
  const [revealed, setRevealed] = useState(false);
  const wheel = useRef<HTMLElement>(null);
  const items = useMemo(() => records.map((record) => record.taskTitle), [records]);
  const selected = records[index];

  useEffect(() => {
    if (hidden) {
      setRevealed(false);
      return;
    }
    const trackPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.buttons) return;
      const bounds = wheel.current?.getBoundingClientRect();
      if (!bounds) return;
      const x = event.clientX;
      setRevealed((open) => x <= (open ? bounds.right + 16 : bounds.left + 48));
    };
    const reset = () => setRevealed(false);
    const leaveWindow = (event: PointerEvent) => {
      if (!event.relatedTarget) reset();
    };
    window.addEventListener("pointermove", trackPointer, { capture: true, passive: true });
    window.addEventListener("pointerout", leaveWindow);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("pointermove", trackPointer, true);
      window.removeEventListener("pointerout", leaveWindow);
      window.removeEventListener("blur", reset);
    };
  }, [hidden]);

  return (
    <section
      className="forest-memory-wheel"
      ref={wheel}
      data-revealed={revealed}
      aria-label="任务记忆"
      hidden={hidden}
      onClickCapture={(event) => {
        if (event.target instanceof Element &&
            event.target.closest('[role="option"][aria-selected="true"]')) {
          onOpen(selected);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLElement &&
            event.target.getAttribute("role") === "listbox") {
          event.preventDefault();
          onOpen(selected);
        }
      }}
    >
      <div className="forest-memory-wheel-track">
        <OptionWheel
          items={items}
          defaultSelected={defaultSelected}
          textColor="#7BACA2"
          activeColor="#7BACA2"
          side="left"
          fontSize={3.3}
          spacing={1.95}
          curve={0}
          tilt={0}
          blur={2}
          fade={0.25}
          smoothing={200}
          inset={80}
          loop={false}
          draggable={false}
          soundUrl={`${import.meta.env.BASE_URL}sounds/click-soft.wav`}
          soundVolume={0.5}
          onChange={setIndex}
        />
      </div>
    </section>
  );
}
