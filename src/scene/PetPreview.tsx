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
    follower = useRef<Group>(null),
    velocity = useRef(new Vector2()),
    eyes = useRef<Group>(null),
    start = useRef(-Infinity),
    last = useRef(useCompanionUI.getState().serial);
  const action = useCompanionUI();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ clock, viewport }, delta) => {
    if (!ref.current || !follower.current || !active || document.hidden) return;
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
    const halfX = viewport.width / 2;
    const halfY = viewport.height / 2;
    const radiusX = pet.shape === "cloud" || pet.shape === "capsule" ? .33 : .29;
    const radiusY = .29;
    const rawX = reduced ? 0 : gaze.current.x * halfX;
    const rawY = reduced ? 0 : -gaze.current.y * halfY;
    const contactX = MathUtils.smoothstep(Math.abs(rawX), Math.max(0, halfX - radiusX), halfX);
    const contactY = MathUtils.smoothstep(Math.abs(rawY), Math.max(0, halfY - radiusY), halfY);
    const scaleX = MathUtils.damp(ref.current.scale.x, (1 - stretch * .6) * (1 - .30 * contactX + .13 * contactY), 18, delta);
    const scaleY = MathUtils.damp(ref.current.scale.y, (1 + stretch) * (1 - .30 * contactY + .13 * contactX), 18, delta);
    ref.current.scale.set(scaleX, scaleY, 1 - stretch * .6);
    ref.current.position.y += stretch * .24;
    // The front of the model projects larger than the plane at its center.
    const limitX = Math.max(0, halfX * .94 - radiusX * scaleX);
    const limitY = Math.max(0, halfY * .94 - radiusY * scaleY);
    const point = follower.current.position;
    const speed = velocity.current;
    const step = Math.min(delta, 1 / 30);
    const targetX = MathUtils.clamp(rawX, -limitX, limitX);
    const targetY = MathUtils.clamp(rawY, -limitY, limitY);
    if (reduced) {
      point.set(0, 0, 0);
      speed.set(0, 0);
    } else {
      // Implicit spring: mass 1, stiffness 100, damping 10.
      const divisor = 1 + 10 * step + 100 * step * step;
      speed.x = (speed.x + 100 * step * (targetX - point.x)) / divisor;
      speed.y = (speed.y + 100 * step * (targetY - point.y)) / divisor;
      point.x = MathUtils.clamp(point.x + speed.x * step, -limitX, limitX);
      point.y = MathUtils.clamp(point.y + speed.y * step, -limitY, limitY);
      if (Math.abs(point.x) === limitX && point.x * speed.x > 0) speed.x = 0;
      if (Math.abs(point.y) === limitY && point.y * speed.y > 0) speed.y = 0;
    }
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
    <group ref={follower}>
      <group ref={ref}>
        <CompanionBody pet={pet} jelly={jelly} eyeRig={eyes} />
      </group>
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
    const host = preview.current;
    host?.addEventListener("pointermove", look, { passive: true });
    host?.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      reset();
      host?.removeEventListener("pointermove", look);
      host?.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
    };
  }, [active]);
  return (
    <div className="pet-preview" ref={preview}>
      <Canvas
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0, 1.75], fov: 38 }}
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
