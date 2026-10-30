import { useEffect, useRef } from "react";
import {
  decodeAudioData,
  getAudioContext,
  playSound,
  type SoundPlayback,
} from "@/lib/sound-engine";
import { drop002Sound } from "@/sounds/drop-002";

/** One sound per entered parcel, with no delayed playback after leaving it. */
export function useForestHoverSound(id: string | null, enabled: boolean) {
  const playback = useRef<SoundPlayback | null>(null);
  useEffect(() => {
    const unlock = () => {
      const context = getAudioContext();
      void context
        .resume()
        .then(() => decodeAudioData(drop002Sound.dataUri))
        .catch(() => {});
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    playback.current?.stop();
    playback.current = null;
    if (
      id &&
      enabled &&
      !document.hidden &&
      getAudioContext().state === "running"
    ) {
      void playSound(drop002Sound.dataUri, { volume: 0.35 })
        .then((sound) => {
          if (cancelled) sound.stop();
          else playback.current = sound;
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      playback.current?.stop();
      playback.current = null;
    };
  }, [id, enabled]);
}
