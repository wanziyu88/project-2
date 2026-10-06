import { RoundedBox } from "@react-three/drei";
export type Vec3 = [number, number, number];
export function Block({
  position,
  size,
  color,
  rotation = [0, 0, 0],
}: {
  position: Vec3;
  size: Vec3;
  color: string;
  rotation?: Vec3;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
}
export function Base({ color, top }: { color: string; top: string }) {
  return (
    <>
      <RoundedBox
        args={[6.4, 0.38, 4.65]}
        radius={0.17}
        smoothness={4}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} />
      </RoundedBox>
      <RoundedBox
        args={[6.2, 0.15, 4.45]}
        radius={0.07}
        smoothness={4}
        position={[0, 0.23, 0]}
        receiveShadow
      >
        <meshStandardMaterial color={top} />
      </RoundedBox>
    </>
  );
}
export function Ball({
  position,
  scale = [1, 1, 1],
  color,
  radius = 0.15,
}: {
  position: Vec3;
  scale?: Vec3;
  color: string;
  radius?: number;
}) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[radius, 20, 16]} />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
  );
}
