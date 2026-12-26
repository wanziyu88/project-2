import { useEffect } from "react";
import { toast } from "sonner";
import { workspaceService } from "@/services/workspaceService";
import { localDay, onlineGoalSeconds } from "@/utils/companionConfig";

export function usePetTime() {
  useEffect(() => {
    let day = localDay();
    let lastTick = performance.now();
    let counting = !document.hidden && document.hasFocus();
    let pending = 0;

    function awardLogin() {
      try {
        workspaceService.awardDailyLogin();
      } catch (error) {
        toast.error((error as Error).message, { id: "points-save-failed" });
      }
    }

    function flush() {
      const seconds = Math.min(12, Math.floor(pending / 1000));
      if (!seconds) return;
      pending -= seconds * 1000;
      const recordedDay = day;
      const save = (lock: Lock | true | null) => {
        if (!lock || localDay() !== recordedDay) return;
        workspaceService.addPetTime(seconds);
      };
      const failed = () => {
        toast.error("Couldn't save active time.", { id: "points-save-failed" });
      };
      if (navigator.locks) {
        void navigator.locks.request("gridtogether-pet-time", save).catch(failed);
      } else {
        try { save(true); } catch { failed(); }
      }
    }

    function tick(force = false) {
      const now = performance.now();
      const today = localDay();
      if (today !== day) {
        day = today;
        pending = 0;
        awardLogin();
      } else {
        const care = workspaceService.getSnapshot().petCare;
        if (counting && now - lastTick <= 2500 &&
            !(care?.day === day && care.seconds >= onlineGoalSeconds)) {
          pending += now - lastTick;
        }
        if (force || pending >= 5000) flush();
      }
      lastTick = now;
      counting = !document.hidden && document.hasFocus();
    }

    awardLogin();
    const changeVisibility = () => tick(true);
    const timer = window.setInterval(() => tick(), 1000);
    window.addEventListener("focus", changeVisibility);
    window.addEventListener("blur", changeVisibility);
    document.addEventListener("visibilitychange", changeVisibility);
    window.addEventListener("pagehide", changeVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", changeVisibility);
      window.removeEventListener("blur", changeVisibility);
      document.removeEventListener("visibilitychange", changeVisibility);
      window.removeEventListener("pagehide", changeVisibility);
      tick(true);
    };
  }, []);
}
