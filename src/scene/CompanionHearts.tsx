import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Shape, type Group, type MeshBasicMaterial } from "three";

export const companionHopDuration = 0.24;
export const companionReactionDuration = 0.65;

const shape = new Shape();
shape.moveTo(0, -0.55);
shape.bezierCurveTo(-0.23, -0.25, -0.73, 0.12, -0.48, 0.43);
shape.bezierCurveTo(-0.32, 0.63, -0.09, 0.53, 0, 0.32);
shape.bezierCurveTo(0.09, 0.53, 0.32, 0.63, 0.48, 0.43);
shape.bezierCurveTo(0.73, 0.12, 0.23, -0.25, 0, -0.55);

const particles = [
  { x: -.23, y: .06, size: .105, delay: 0 },
  { x: .25, y: .13, size: .12, delay: .06 },
  { x: .08, y: .24, size: .075, delay: .12 },
];

export function CompanionHearts({
  color,
  elapsed,
  motion,
  depth = 0,
}: {
  color: string;
  elapsed: RefObject<number>;
  motion: boolean;
  depth?: number;
}) {
  const group = useRef<Group>(null);
  const materials = useRef<(MeshBasicMaterial | null)[]>([]);

  useFrame(({ camera }) => {
    if (!group.current) return;
    const time = elapsed.current;
    group.current.visible = time < companionReactionDuration;
    if (!group.current.visible) return;
    group.current.quaternion.copy(camera.quaternion);
    group.current.children.forEach((heart, i) => {
      const { x, y, size, delay } = particles[i];
      const progress = (time - delay) / (companionReactionDuration - .12);
      const material = materials.current[i];
      if (!material) return;
      heart.visible = progress >= 0 && progress < 1;
      if (!heart.visible) return;
      const drift = motion ? 1 - (1 - progress) ** 3 : 1;
      heart.position.set(x * (.58 + .65 * drift), y + .16 * drift, depth);
      heart.scale.setScalar(size);
      heart.rotation.z = x * .75;
      material.opacity = Math.min(progress * 9, (1 - progress) * 3, 1);
    });
  });

  return (
    <group ref={group} visible={false}>
      {particles.map(({ delay }, i) => (
        <mesh key={delay} raycast={() => null}>
          <shapeGeometry args={[shape, 12]} />
          <meshBasicMaterial
            ref={(material) => { materials.current[i] = material; }}
            color={color}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
