import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, Vector2, type Group } from "three";
import { CompanionBody } from "./CompanionBody";
import type { Companion } from "@/types";
import { useCompanionUI } from "@/store/useCompanionUI";
function Animated({
  pet,
  active,
  jelly,
  gaze,
}: {
  pet: Companion;
  active: boolean;
  jelly: boolean;
  gaze: RefObject<Vector2>;
}) {
  const ref = useRef<Group>(null),
    eyes = useRef<Group>(null),
    start = useRef(-Infinity),
    last = useRef(useCompanionUI.getState().serial);
  const action = useCompanionUI();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ clock }, delta) => {
    if (!ref.current || !active || document.hidden) return;
    if (last.current !== action.serial) {
      last.current = action.serial;
      start.current = clock.elapsedTime;
    }
    const t = clock.elapsedTime,
      elapsed = t - start.current,
      duration = action.action === "pet" ? .8 : action.action === "feed" ? 1.15 : 2.4,
      play = action.memberId === "lin" && elapsed < duration;
    ref.current.position.y = reduced
      ? 0
      : play
        ? Math.abs(Math.sin(t * 7)) * 0.07
        : Math.sin(t * 1.6) * 0.015;
    const stretch = reduced ? 0 : play ? Math.sin(elapsed / duration * Math.PI * 4) * .14 * Math.exp(-elapsed / duration) : Math.sin(t * 1.6) * .025;
    ref.current.scale.set(1 - stretch * .6, 1 + stretch, 1 - stretch * .6);
    ref.current.position.y += stretch * .24;
    ref.current.rotation.z = reduced
      ? 0
      : play && action.action === "pet"
        ? Math.sin(t * 8) * 0.15
        : 0;
    ref.current.rotation.y = reduced
      ? 0
      : play && action.action === "celebrate"
        ? elapsed * 4
        : play && action.action === "wave"
          ? Math.sin(t * 8) * 0.3
          : 0;
    if (eyes.current) {
      const { rotation } = eyes.current;
      rotation.x = MathUtils.damp(rotation.x, reduced || play ? 0 : gaze.current.y * .19, 10, delta);
      rotation.y = MathUtils.damp(rotation.y, reduced || play ? 0 : gaze.current.x * .28, 10, delta);
    }
  });
  return (
    <group ref={ref}>
      <CompanionBody pet={pet} jelly={jelly} eyeRig={eyes} />
    </group>
  );
}
export default function PetPreview({
  pet,
  active,
  jelly = false,
}: {
  pet: Companion;
  active: boolean;
  jelly?: boolean;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const gaze = useRef(new Vector2());
  useEffect(() => {
    if (!active) return;
    const reset = () => gaze.current.set(0, 0);
    const look = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !preview.current) return;
      const { left, top, width, height } = preview.current.getBoundingClientRect();
      if (!width || !height) return;
      gaze.current.set(
        MathUtils.clamp((event.clientX - left - width / 2) / (width / 2), -1, 1),
        MathUtils.clamp((event.clientY - top - height / 2) / (height / 2), -1, 1),
      );
    };
    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget) reset();
    };
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerout", leave);
    window.addEventListener("blur", reset);
    return () => {
      reset();
      window.removeEventListener("pointermove", look);
      window.removeEventListener("pointerout", leave);
      window.removeEventListener("blur", reset);
    };
  }, [active]);
  return (
    <div className="pet-preview" ref={preview}>
      <Canvas
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0.35, 1.75], fov: 38 }}
        dpr={[1, 1.5]}
        fallback={
          <div
            className="pet-orb"
            style={{
              background: pet.color,
              color: "#ffffff",
            }}
          >
            ••
          </div>
        }
      >
        <ambientLight intensity={2} />
        <directionalLight position={[2, 3, 4]} intensity={2} />
        <Animated pet={pet} active={active} jelly={jelly} gaze={gaze} />
      </Canvas>
    </div>
  );
}
