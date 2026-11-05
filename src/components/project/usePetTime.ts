import { useEffect } from "react";
import { workspaceService } from "@/services/workspaceService";
import { localDay } from "@/utils/companionConfig";

export function usePetTime() {
  useEffect(() => {
    let lastInput = -Infinity;
    let lastTick = performance.now();
    let pending = 0;
    let day = localDay();
    const input = (event: Event) => {
      if (event.isTrusted) lastInput = performance.now();
    };
    const events = ["pointerdown", "pointermove", "keydown", "touchstart"];
    const reset = () => {
      lastTick = performance.now();
      lastInput = -Infinity;
    };
    for (const event of events)
      window.addEventListener(event, input, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;
      const today = localDay();
      if (today !== day) {
        day = today;
        pending = 0;
        return;
      }
      if (
        document.hidden ||
        !document.hasFocus() ||
        now - lastInput > 60000 ||
        elapsed > 2500
      )
        return;
      pending += elapsed;
      if (pending < 10000) return;
      const seconds = Math.min(12, Math.floor(pending / 1000));
      pending -= seconds * 1000;
      if (!navigator.locks) return;
      void navigator.locks
        .request("gridtogether-pet-time", { ifAvailable: true }, (lock) => {
          if (lock && !document.hidden && document.hasFocus())
            workspaceService.addPetTime(seconds);
        })
        .catch(() => {
          /* A failed write grants no points. */
        });
    }, 1000);
    return () => {
      window.clearInterval(timer);
      for (const event of events) window.removeEventListener(event, input);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);
}
