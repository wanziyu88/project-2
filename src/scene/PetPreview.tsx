import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { CompanionBody } from "./CompanionBody";
import type { Companion } from "@/types";
import { useCompanionUI } from "@/store/useCompanionUI";
function Animated({
  pet,
  active,
  engineer,
  jelly,
}: {
  pet: Companion;
  active: boolean;
  engineer: boolean;
  jelly: boolean;
}) {
  const ref = useRef<Group>(null),
    start = useRef(-Infinity),
    last = useRef(useCompanionUI.getState().serial);
  const action = useCompanionUI();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ clock }) => {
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
    const stretch = !reduced && play ? Math.sin(elapsed / duration * Math.PI * 4) * .08 : 0;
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
  });
  return (
    <group ref={ref}>
      <CompanionBody pet={pet} engineer={engineer} jelly={jelly} />
    </group>
  );
}
export default function PetPreview({
  pet,
  active,
  engineer = false,
  jelly = false,
}: {
  pet: Companion;
  active: boolean;
  engineer?: boolean;
  jelly?: boolean;
}) {
  return (
    <div className="pet-preview">
      <Canvas
        frameloop={active ? "always" : "never"}
        camera={{ position: [0, 0.35, 1.4], fov: 38 }}
        dpr={[1, 1.5]}
        fallback={
          <div
            className="pet-orb"
            style={{
              background: `radial-gradient(circle at 35% 25%, white, ${pet.color})`,
            }}
          >
            ••
          </div>
        }
      >
        <ambientLight intensity={2} />
        <directionalLight position={[2, 3, 4]} intensity={2} />
        <Animated pet={pet} active={active} engineer={engineer} jelly={jelly} />
      </Canvas>
    </div>
  );
}
