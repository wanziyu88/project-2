import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, Vector2, type Group } from "three";
import { CompanionBody } from "./CompanionBody";
import { CompanionHearts, companionHopDuration, companionReactionDuration } from "./CompanionHearts";
import { useSceneMotion } from "./useSceneMotion";
import type { Companion } from "@/types";
import { useCompanionUI } from "@/store/useCompanionUI";
function Animated({
  pet,
  active,
  gaze,
  onPet,
}: {
  pet: Companion;
  active: boolean;
  gaze: RefObject<Vector2>;
  onPet: () => void;
}) {
  const follower = useRef<Group>(null),
    body = useRef<Group>(null),
    velocity = useRef(new Vector2()),
    eyes = useRef<Group>(null),
    reaction = useRef(Infinity),
    untilBlink = useRef(MathUtils.randFloat(2, 5)),
    blinkElapsed = useRef(Infinity),
    start = useRef(-Infinity),
    last = useRef(useCompanionUI.getState().serial);
  const action = useCompanionUI();
  const canvas = useThree(({ gl }) => gl.domElement);
  const reduced = !useSceneMotion();
  useFrame(({ clock, viewport }, delta) => {
    if (!follower.current || !body.current || !active || document.hidden) return;
    if (last.current !== action.serial) {
      last.current = action.serial;
      start.current = clock.elapsedTime;
    }
    const elapsed = clock.elapsedTime - start.current,
      duration = action.action === "pet" ? .8 : action.action === "feed" ? 1.15 : 2.4,
      play = action.memberId === "lin" && elapsed < duration;
    const halfX = viewport.width / 2;
    const halfY = viewport.height / 2;
    const radiusX = pet.shape === "cloud" || pet.shape === "capsule" ? .33 : .29;
    const radiusY = .31;
    const rawX = reduced ? 0 : gaze.current.x * halfX;
    const rawY = reduced ? 0 : -gaze.current.y * halfY;
    const limitX = Math.max(0, halfX - radiusX);
    const limitY = Math.max(0, halfY - radiusY);
    const point = follower.current.position;
    const speed = velocity.current;
    const step = Math.min(delta, 1 / 30);
    const blinkStep = Math.min(delta, .2);
    untilBlink.current -= blinkStep;
    if (untilBlink.current <= 0) {
      blinkElapsed.current = 0;
      untilBlink.current = MathUtils.randFloat(2, 5);
    } else {
      blinkElapsed.current += blinkStep;
    }
    if (reaction.current < companionReactionDuration) reaction.current += step;
    const hopping = reaction.current < companionHopDuration;
    const targetX = MathUtils.clamp(rawX, -limitX, limitX);
    const targetY = MathUtils.clamp(rawY, -limitY, limitY);
    if (reduced) {
      point.set(0, 0, 0);
      speed.set(0, 0);
    } else if (!hopping) {
      // Implicit spring: mass 1, stiffness 100, damping 10.
      const divisor = 1 + 10 * step + 100 * step * step;
      speed.x = (speed.x + 100 * step * (targetX - point.x)) / divisor;
      speed.y = (speed.y + 100 * step * (targetY - point.y)) / divisor;
      point.x = MathUtils.clamp(point.x + speed.x * step, -limitX, limitX);
      point.y = MathUtils.clamp(point.y + speed.y * step, -limitY, limitY);
      if (Math.abs(point.x) === limitX && point.x * speed.x > 0) speed.x = 0;
      if (Math.abs(point.y) === limitY && point.y * speed.y > 0) speed.y = 0;
    }
    const hopHeight = MathUtils.clamp(limitY - point.y + .05, .05, .16);
    const hop = hopping && !reduced ? Math.sin(Math.PI * reaction.current / companionHopDuration) : 0;
    body.current.position.y = hopHeight * hop;
    if (eyes.current) {
      const { position, scale } = eyes.current;
      const x = reduced ? 0 : gaze.current.x;
      const y = reduced ? 0 : gaze.current.y;
      const expression = play && !reduced ? Math.sin(Math.PI * elapsed / duration) : 0;
      const height = action.action === "feed" ? 1 + .35 * expression : 1 - .75 * expression;
      // The drop narrows above the eyes, so keep the enlarged pair inside its outline.
      const horizontalReach = pet.shape === "drop"
        ? MathUtils.lerp(.035, .085, (y + 1) / 2)
        : .085;
      position.x = MathUtils.damp(position.x, x * horizontalReach, 10, delta);
      position.y = MathUtils.damp(position.y, -y * .064, 10, delta);
      scale.x = MathUtils.damp(scale.x, 1 + .15 * expression, 18, delta);
      const pettingBlink = hopping ? Math.sin(Math.PI * reaction.current / companionHopDuration) ** 3 : 0;
      const idleBlink = blinkElapsed.current < .17 ? Math.sin(Math.PI * blinkElapsed.current / .17) : 0;
      const blink = Math.max(pettingBlink, idleBlink);
      scale.y = MathUtils.damp(scale.y, height * (1 - .25 * Math.abs(y)) * (1 - .96 * blink), 36, delta);
    }
  });
  return (
    <group ref={follower}>
      <CompanionHearts color={pet.color} elapsed={reaction} motion={!reduced} depth={-.06} />
      <group
        ref={body}
        onDoubleClick={(event) => {
          event.stopPropagation();
          if (!active) return;
          onPet();
          if (reaction.current >= companionReactionDuration) {
            reaction.current = 0;
            velocity.current.set(0, 0);
          }
        }}
        onPointerOver={() => { canvas.style.cursor = "pointer"; }}
        onPointerOut={() => { canvas.style.cursor = ""; }}
      >
        <CompanionBody pet={pet} flat eyeRig={eyes} />
      </group>
    </group>
  );
}
export default function PetPreview({
  pet,
  active,
  onPet,
}: {
  pet: Companion;
  active: boolean;
  onPet: () => void;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const gaze = useRef(new Vector2());
  useEffect(() => {
    if (!active) return;
    const reset = () => gaze.current.set(0, 0);
    const look = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = preview.current?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height) return;
      gaze.current.set(
        MathUtils.clamp(2 * (event.clientX - bounds.left) / bounds.width - 1, -1, 1),
        MathUtils.clamp(2 * (event.clientY - bounds.top) / bounds.height - 1, -1, 1),
      );
    };
    window.addEventListener("pointermove", look, { capture: true, passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      reset();
      window.removeEventListener("pointermove", look, true);
      document.documentElement.removeEventListener("pointerleave", reset);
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
            onDoubleClick={onPet}
            style={{
              background: pet.color,
              color: "#ffffff",
            }}
          >
            ••
          </div>
        }
      >
        <Animated pet={pet} active={active} gaze={gaze} onPet={onPet} />
      </Canvas>
    </div>
  );
}
