import { Pause, Play } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import videoUrl from "./assets/about-background.mp4";
import posterUrl from "./assets/about-background.webp";

export default function AboutBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [playOverride, setPlayOverride] = useState<boolean>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || failed) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;

    function syncPlayback() {
      if (!video) return;
      if (inView && !document.hidden && (playOverride ?? !reducedMotion.matches)) {
        void video.play().catch(() => setPlaying(false));
      } else {
        video.pause();
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, [playOverride, failed]);

  return (
    <>
      <div className="about-media" aria-hidden="true">
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      </div>
      {!failed && (
        <button
          className="about-video-toggle"
          type="button"
          aria-label={playing ? "Pause background video" : "Play background video"}
          onClick={() => {
            if (playing) videoRef.current?.pause();
            else void videoRef.current?.play().catch(() => setPlaying(false));
            setPlayOverride(!playing);
          }}
        >
          {playing ? <Pause size={17} weight="fill" /> : <Play size={17} weight="fill" />}
        </button>
      )}
    </>
  );
}
