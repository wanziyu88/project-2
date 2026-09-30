import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { Member } from "@/types";
export function Companion3D({
  member,
  position,
  task,
}: {
  member: Member;
  position: [number, number, number];
  task: string;
}) {
  const ref = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useFrame(({ clock }) => {
    if (ref.current && !reduced)
      ref.current.position.y =
        position[1] + Math.sin(clock.elapsedTime * 1.7 + position[0]) * 0.065;
  });
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={() => setHover(!hover)}
    >
      <mesh castShadow>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial color={member.color} roughness={0.35} />
      </mesh>
      {[-0.085, 0.085].map((x) => (
        <mesh key={x} position={[x, 0.045, 0.212]}>
          <sphereGeometry args={[0.048, 16, 16]} />
          <meshBasicMaterial color="white" />
        </mesh>
      ))}
      <mesh position={[0, 0.27, 0]} rotation={[0, 0, 0.25]}>
        <coneGeometry args={[0.18, 0.32, 8]} />
        <meshStandardMaterial color={member.color} />
      </mesh>
      {hover && (
        <Html position={[0, 0.65, 0]} center style={{ pointerEvents: "none" }}>
          <div className="companion-tooltip">
            <b>{member.name}</b>
            <span>{task}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
