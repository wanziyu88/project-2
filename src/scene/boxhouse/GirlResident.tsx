import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, Group, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { usePalette } from "./parts";
import { BASE_VOLUMES, type Palette, type Vec3 } from "./boxHouseConfig";

// Soft clay shapes are merged by colour: the resident needs only eight draws.
function makeParts(head: boolean, palette: Palette) {
  const parts = new Map<string, BufferGeometry[]>();
  const ball = (color: string, at: Vec3, size: Vec3, tilt = 0) => {
    const g = new SphereGeometry(1, 12, 8);
    g.scale(...size);
    g.rotateZ(tilt);
    g.translate(...at);
    parts.set(color, [...(parts.get(color) ?? []), g]);
  };
  const red = palette.teal,
    skin = "#f2cda0",
    hair = "#805c42",
    white = palette.cream;
  if (head) {
    ball(hair, [0, 0, -0.035], [0.159, 0.155, 0.118]);
    for (const x of [-0.13, 0.13]) {
      ball(hair, [x, -0.095, -0.045], [0.054, 0.137, 0.077], x * 0.6);
      ball(skin, [x * 1.05, -0.012, 0.025], [0.035, 0.042, 0.027]);
    }
    ball(skin, [0, -0.015, 0.035], [0.14, 0.123, 0.105]);
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.047;
      ball(
        hair,
        [x, 0.078 - Math.abs(x) * 0.1, 0.094],
        [0.031, 0.068, 0.032],
        x * 1.6,
      );
    }
    for (const x of [-0.086, 0.086])
      ball(
        palette.pink,
        [x, 0.157, 0.005],
        [0.085, 0.052, 0.045],
        x > 0 ? 0.25 : -0.25,
      );
    ball(palette.pink, [0, 0.149, 0.025], [0.03, 0.035, 0.037]);
  } else {
    ball(white, [0, 0.087, 0], [0.181, 0.064, 0.133]);
    ball(red, [0, 0.11, -0.005], [0.177, 0.07, 0.131]);
    ball(red, [0, 0.2, -0.02], [0.119, 0.114, 0.089]);
    for (const x of [-1, 1]) {
      ball(skin, [x * 0.087, -0.035, 0.15], [0.047, 0.1, 0.045]);
      ball(palette.pink, [x * 0.087, -0.125, 0.175], [0.059, 0.042, 0.079]);
      ball(skin, [x * 0.155, 0.14, 0.075], [0.039, 0.086, 0.041], x * 0.35);
      ball(white, [x * 0.144, 0.187, -0.002], [0.048, 0.027, 0.052], x * 0.4);
      ball(red, [x * 0.132, 0.226, -0.02], [0.052, 0.068, 0.058], x * 0.4);
      ball(white, [x * 0.044, 0.276, 0.058], [0.045, 0.02, 0.047], x * 0.35);
    }
  }
  return [...parts].map(([color, geometries]) => {
    const geometry = mergeGeometries(geometries)!;
    geometries.forEach((g) => g.dispose());
    return { color, geometry };
  });
}
function ClayParts({ head = false }: { head?: boolean }) {
  const palette = usePalette();
  const parts = useMemo(() => makeParts(head, palette), [head, palette]);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);
  return (
    <>
      {parts.map((p) => (
        <mesh key={p.color} geometry={p.geometry} castShadow receiveShadow>
          <meshStandardMaterial color={p.color} roughness={0.78} />
        </mesh>
      ))}
    </>
  );
}
export function GirlResident({
  animate,
  ready,
}: {
  animate: boolean;
  ready: () => boolean;
}) {
  const head = useRef<Group>(null),
    eyes = useRef<Group>(null),
    body = useRef<Group>(null);
  const elapsed = useRef(0);
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [animate, invalidate]);
  useFrame((_, delta) => {
    const active = animate && ready();
    if (active) elapsed.current += Math.min(delta, 0.05);
    const t = elapsed.current;
    if (head.current)
      head.current.rotation.y = active ? Math.sin(t * 0.65) * 0.024 : 0;
    if (body.current)
      body.current.scale.y = active ? 1 + Math.sin(t * 1.8) * 0.003 : 1;
    if (eyes.current) {
      const phase = t % 5.2;
      eyes.current.scale.y =
        active && phase > 4.95
          ? Math.max(0.08, Math.abs(phase - 5.075) / 0.125)
          : 1;
    }
    if (active) invalidate();
  });
  return (
    <group
      name="boxhouse-girl"
      position={[BASE_VOLUMES[2].center[0], 0.537, BASE_VOLUMES[2].center[2]]}
      rotation={[0, Math.PI, 0]}
    >
      <group ref={body}>
        <ClayParts />
      </group>
      <group ref={head} position={[0, 0.371, -0.015]}>
        <ClayParts head />
        <group ref={eyes} position={[0, -0.02, 0.132]}>
          {[-0.052, 0.052].map((x) => (
            <mesh key={x} position={[x, 0, 0]} scale={[0.012, 0.019, 0.01]}>
              <sphereGeometry args={[1, 10, 6]} />
              <meshStandardMaterial color="#252827" roughness={0.36} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
