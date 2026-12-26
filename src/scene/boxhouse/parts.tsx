import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { RoundedBox } from "@react-three/drei";
import {
  CatmullRomCurve3,
  Color,
  Euler,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  Vector3,
} from "three";
import { SIZE, PALETTE, type Palette, type Vec3 } from "./boxHouseConfig";
export const PaletteContext = createContext<Palette>(PALETTE);
export const usePalette = () => useContext(PaletteContext);
export function Block({
  at,
  size,
  color,
  radius = 0.035,
  rotation = [0, 0, 0],
  name,
}: {
  at: Vec3;
  size: Vec3;
  color: string;
  radius?: number;
  rotation?: Vec3;
  name?: string;
}) {
  const p = usePalette();
  const roughness = color === p.pink || color === p.cream ? 0.94
    : color === p.wood || color === p.lightWood ? 0.78 : 0.58;
  return (
    <RoundedBox
      name={name}
      args={size}
      radius={Math.max(0.001, Math.min(radius, ...size.map((n) => n / 2.1)))}
      smoothness={2}
      bevelSegments={2}
      position={at}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={roughness} />
    </RoundedBox>
  );
}
export function Ball({
  at,
  scale,
  color,
  radius = 1,
  glow = false,
}: {
  at: Vec3;
  scale?: Vec3;
  color: string;
  radius?: number;
  glow?: boolean;
}) {
  return (
    <mesh position={at} scale={scale} castShadow>
      <sphereGeometry args={[radius, 12, 8]} />
      <meshStandardMaterial
        color={color}
        roughness={0.8}
        emissive={glow ? color : "#000000"}
        emissiveIntensity={glow ? 0.8 : 0}
      />
    </mesh>
  );
}
export function Rod({
  a,
  b,
  radius = 0.025,
  color,
}: {
  a: Vec3;
  b: Vec3;
  radius?: number;
  color: string;
}) {
  const { center, length, quaternion } = useMemo(() => {
    const start = new Vector3(...a),
      end = new Vector3(...b),
      direction = end.clone().sub(start);
    return {
      center: start.add(end).multiplyScalar(0.5),
      length: direction.length(),
      quaternion: new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        direction.normalize(),
      ),
    };
  }, [a.join(), b.join()]);
  return (
    <mesh
      position={center}
      rotation={undefined}
      quaternion={quaternion}
      castShadow
    >
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </mesh>
  );
}
function roundedPath<T extends Shape | Path>(
  p: T,
  w: number,
  h: number,
  r: number,
): T {
  const x = -w / 2,
    y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  p.closePath();
  return p;
}
export function ShellRing({
  y,
  height,
  color,
  width = SIZE.width,
  depth = SIZE.depth,
  wall = 0.14,
}: {
  y: number;
  height: number;
  color: string;
  width?: number;
  depth?: number;
  wall?: number;
}) {
  const geometry = useMemo(() => {
    const shape = roundedPath(new Shape(), width, depth, 0.25);
    shape.holes.push(
      roundedPath(new Path(), width - wall * 2, depth - wall * 2, 0.16),
    );
    const g = new ExtrudeGeometry(shape, {
      depth: height - 0.04,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      curveSegments: 5,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.02, 0);
    return g;
  }, [width, depth, wall, height]);
  return (
    <mesh geometry={geometry} position={[0, y, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.76} />
    </mesh>
  );
}
export function Cable({
  points,
  color,
  radius = 0.012,
}: {
  points: Vec3[];
  color: string;
  radius?: number;
}) {
  const curve = useMemo(
    () => new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    [JSON.stringify(points)],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, 24, radius, 5, false]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}
export function RepeatedBlocks({
  items,
  color,
}: {
  items: { at: Vec3; size: Vec3; color?: string; rotation?: Vec3 }[];
  color: string;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const m = new Matrix4();
    for (let i = 0; i < items.length; i++) {
      m.compose(
        new Vector3(...items[i].at),
        new Quaternion().setFromEuler(
          new Euler(...(items[i].rotation ?? [0, 0, 0])),
        ),
        new Vector3(...items[i].size),
      );
      ref.current.setMatrixAt(i, m);
      ref.current.setColorAt(i, new Color(items[i].color ?? "#ffffff"));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [JSON.stringify(items)]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={0.8} />
    </instancedMesh>
  );
}
export function Plant({ at, scale = 1 }: { at: Vec3; scale?: number }) {
  const p = usePalette();
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const m = new Matrix4(),
      q = new Quaternion(),
      up = new Vector3(0, 1, 0),
      yAxis = new Vector3(0, 1, 0);
    for (let i = 0; i < 6; i++) {
      const end = new Vector3(0.1, 0.39 + (i % 2) * 0.04, 0).applyAxisAngle(
          yAxis,
          i * 2.4,
        ),
        start = new Vector3(0, 0.22, 0);
      const delta = end.clone().sub(start);
      q.setFromUnitVectors(up, delta.clone().normalize());
      m.compose(
        start.clone().add(end).multiplyScalar(0.5),
        q,
        new Vector3(0.009, delta.length() / 2, 0.009),
      );
      ref.current.setMatrixAt(i * 2, m);
      ref.current.setColorAt(i * 2, new Color(p.teal));
      const center = new Vector3(0.12, 0.38 + (i % 2) * 0.04, 0).applyAxisAngle(
        yAxis,
        i * 2.4,
      );
      q.setFromAxisAngle(yAxis, i * 2.4).multiply(
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.7),
      );
      m.compose(center, q, new Vector3(0.052, 0.15, 0.045));
      ref.current.setMatrixAt(i * 2 + 1, m);
      ref.current.setColorAt(i * 2 + 1, new Color(i % 2 ? p.teal : p.leaf));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [p]);
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.1, 0.24, 12]} />
        <meshStandardMaterial color={p.cream} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, 12]} castShadow>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  );
}
export function Books({
  at,
  upright = false,
}: {
  at: Vec3;
  upright?: boolean;
}) {
  const p = usePalette();
  const colors = [p.pink, p.teal, p.lightWood];
  return (
    <group position={at}>
      <RepeatedBlocks
        color="#ffffff"
        items={colors.map((color, i) => ({
          at: upright
            ? [i * 0.095, 0.14 + i * 0.015, 0]
            : [i * 0.015, i * 0.055, 0],
          size: upright ? [0.075, 0.28 + i * 0.03, 0.18] : [0.34, 0.045, 0.23],
          color,
          rotation: upright ? [0, 0, (i - 1) * 0.06] : [0, i * 0.16, 0],
        }))}
      />
    </group>
  );
}
