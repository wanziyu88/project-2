import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  DoubleSide,
  ExtrudeGeometry,
  Path,
  Shape,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Both skins share an actual aperture; no painted rectangle remains behind the glass.
export function WindowPanel({
  width,
  depth,
  bottom,
  thickness,
  color,
}: {
  width: number;
  depth: number;
  bottom: number;
  thickness: number;
  color: string;
}) {
  const geometry = useMemo(() => {
    const s = new Shape();
    s.moveTo(-width / 2, -depth / 2);
    s.lineTo(width / 2, -depth / 2);
    s.lineTo(width / 2, depth / 2);
    s.lineTo(-width / 2, depth / 2);
    s.closePath();
    const h = new Path();
    // Shape Y becomes negative world Z after the extrusion is turned horizontal.
    h.moveTo(-1.35, -1.18);
    h.lineTo(-1.35, 1.18);
    h.lineTo(1.11, 1.18);
    h.lineTo(1.11, -1.18);
    h.closePath();
    s.holes.push(h);
    const g = new ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [width, depth, thickness]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      position={[0, bottom, 0]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
  );
}
export function WindowGlass() {
  const film = useMemo(() => {
    const g = new PlaneGeometry(2.62, 2.52, 28, 26);
    g.rotateX(-Math.PI / 2);
    const vertices = g.getAttribute("position");
    // Unequal diagonal folds taper toward the four taped corners.
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        z = vertices.getZ(i);
      const edge = Math.max(0, (1 - (x / 1.31) ** 2) * (1 - (z / 1.26) ** 2));
      let fold = 0;
      for (let j = 0; j < 7; j++) {
        const d = z - (0.28 + j * 0.16) * x - (j - 3) * 0.36;
        fold +=
          (0.012 + (j % 3) * 0.004) *
          Math.exp(-((d / (0.035 + j * 0.003)) ** 2));
      }
      const cross = 0.007 * Math.sin(x * 13 + z * 8) * Math.sin(z * 7 - x * 3);
      vertices.setY(i, (fold + cross) * Math.sqrt(edge));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const creases = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "rgba(239,244,241,0.21)";
    ctx.fillRect(0, 0, 512, 512);
    // Paired highlights preserve fine folds without adding dense geometry.
    for (let j = 0; j < 9; j++) {
      const start = -160 + j * 74;
      for (const [offset, color, width] of [
        [2, "rgba(120,145,136,0.46)", 2],
        [0, "rgba(255,255,255,0.72)", 3],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(8, start + offset);
        ctx.bezierCurveTo(
          140,
          start + 45,
          350,
          start + 100 + j * 7,
          504,
          start + 180 + j * 10,
        );
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    return new CanvasTexture(canvas);
  }, []);
  const tape = useMemo(() => {
    const pieces = [-1, 1].flatMap((x) =>
      [-1, 1].map((z) => {
        const s = new Shape();
        s.moveTo(-0.22, -0.075);
        s.lineTo(0.2, -0.068);
        s.lineTo(0.215, -0.03);
        s.lineTo(0.204, 0.012);
        s.lineTo(0.22, 0.065);
        s.lineTo(-0.21, 0.078);
        s.lineTo(-0.205, 0.03);
        s.closePath();
        const g = new ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
        g.rotateX(-Math.PI / 2);
        g.rotateY((-x * z * Math.PI) / 4);
        g.translate(x * 1.28, 0.012, z * 1.23);
        return g;
      }),
    );
    const g = mergeGeometries(pieces)!;
    pieces.forEach((p) => p.dispose());
    return g;
  }, []);
  useEffect(
    () => () => {
      film.dispose();
      tape.dispose();
      creases.dispose();
    },
    [film, tape, creases],
  );
  return (
    <group name="boxhouse-wrinkled-window" position={[-0.12, 0.33, 0]}>
      <mesh geometry={film} renderOrder={2}>
        <meshPhysicalMaterial
          color="#f7fffc"
          map={creases}
          transparent
          opacity={1}
          roughness={0.19}
          metalness={0}
          ior={1.45}
          clearcoat={1}
          clearcoatRoughness={0.14}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh name="boxhouse-four-corner-tapes" geometry={tape} renderOrder={3}>
        <meshPhysicalMaterial
          color="#c7c3a2"
          transparent
          opacity={0.64}
          roughness={0.38}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
