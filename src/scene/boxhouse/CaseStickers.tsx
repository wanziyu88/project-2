import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Euler,
  Matrix4,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Vec3 } from "./boxHouseConfig";
import contours from "./assets/sticker-contours.json";
import sourceUrl from "./assets/sticker-reference.png";

/** Original pixels, shared by every sticker. No procedural redraw or recoloring. */
export function useStickerAtlas() {
  const texture = useLoader(TextureLoader, sourceUrl);
  return useMemo(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [texture]);
}

type Sticker = {
  id: number;
  at: Vec3;
  size: [number, number];
  rotation: Vec3;
  early?: boolean;
};
const lid: Sticker[] = [
  ...[0, 1, 2, 3].map((id, i) => ({
    id,
    at: [-2.13, 0.323, [0.68, 1.63, 2.58, 3.55][i]] as Vec3,
    size: [0.91, 0.82] as [number, number],
    rotation: [-Math.PI / 2, 0, [-0.1, 0.08, -0.07, 0.09][i]] as Vec3,
    early: i < 3,
  })),
  ...[4, 6, 7, 10].map((id, i) => ({
    id,
    at: [2.07, 0.323, [0.68, 1.63, 2.58, 3.55][i]] as Vec3,
    size: [0.86, 0.84] as [number, number],
    rotation: [-Math.PI / 2, 0, [0.08, -0.08, 0.06, -0.07][i]] as Vec3,
    early: i < 3,
  })),
  ...[9, 11].map((id, i) => ({
    id,
    at: [-0.66 + i * 1.25, 0.323, 0.53] as Vec3,
    size: [1.04, 0.63] as [number, number],
    rotation: [-Math.PI / 2, 0, i ? 0.05 : -0.05] as Vec3,
  })),
  ...[14, 21].map((id, i) => ({
    id,
    at: [-0.66 + i * 1.25, 0.323, 4.02] as Vec3,
    size: [1.02, 0.49] as [number, number],
    rotation: [-Math.PI / 2, 0, i ? -0.04 : 0.04] as Vec3,
  })),
];
const base: Sticker[] = [
  ...[12, 15, 22].map((id, i) => ({
    id,
    at: [[-1.05, 1.02, 2.4][i], 0.57, 2.223] as Vec3,
    size: [0.52, 0.55] as [number, number],
    rotation: [0, 0, i ? 0.07 : -0.08] as Vec3,
    early: i < 2,
  })),
  ...[-1, 1].flatMap((side) =>
    (side < 0 ? [5, 8, 13, 16] : [17, 18, 19, 20]).map((id, i) => ({
      id,
      at: [side * 3.023, 0.58, [-1.5, -0.5, 0.5, 1.5][i]] as Vec3,
      size: [0.7, 0.64] as [number, number],
      rotation: [0, (side * Math.PI) / 2, i % 2 ? 0.06 : -0.06] as Vec3,
    })),
  ),
];

/** Each contour is a real thin paper model; face UVs sample the untouched atlas. */
function buildSticker(s: Sticker) {
  const item = contours[s.id];
  const [x0, y0, x1, y1] = item.bounds;
  const scale = Math.min(s.size[0] / (x1 - x0), s.size[1] / (y1 - y0));
  const local = (p: number[]) => [
    (p[0] - (x0 + x1) / 2) * scale,
    ((y0 + y1) / 2 - p[1]) * scale,
  ];
  const faces: BufferGeometry[] = [];
  const edges: number[] = [];
  for (const points of item.contours) {
    const shape = new Shape();
    points.forEach((p, i) => {
      const [x, y] = local(p);
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const g = new ShapeGeometry(shape).toNonIndexed();
    const pos = g.getAttribute("position"),
      uv = g.getAttribute("uv");
    for (let i = 0; i < pos.count; i++)
      uv.setXY(
        i,
        (pos.getX(i) / scale + (x0 + x1) / 2) / 816,
        1 - ((y0 + y1) / 2 - pos.getY(i) / scale) / 724,
      );
    faces.push(g);
    points.forEach((p, i) => {
      const [ax, ay] = local(p),
        [bx, by] = local(points[(i + 1) % points.length]);
      edges.push(
        ax,
        ay,
        0,
        bx,
        by,
        0,
        bx,
        by,
        -0.002,
        ax,
        ay,
        0,
        bx,
        by,
        -0.002,
        ax,
        ay,
        -0.002,
      );
    });
  }
  const front = mergeGeometries(faces)!;
  faces.forEach((g) => g.dispose());
  const edge = new BufferGeometry();
  edge.setAttribute("position", new Float32BufferAttribute(edges, 3));
  edge.computeVertexNormals();
  const matrix = new Matrix4().makeRotationFromEuler(new Euler(...s.rotation));
  for (const g of [front, edge]) {
    g.applyMatrix4(matrix);
    g.translate(...s.at);
  }
  return { front, edge, id: item.id };
}

export function CaseStickers({
  part,
  stage,
  texture,
}: {
  part: "lid" | "base";
  stage: number;
  texture: Texture;
}) {
  const model = useMemo(() => {
    const pieces = (part === "lid" ? lid : base)
      .filter((s) => stage === 1 || s.early)
      .map(buildSticker);
    const front = mergeGeometries(pieces.map((p) => p.front))!;
    const edge = mergeGeometries(pieces.map((p) => p.edge))!;
    let firstTriangle = 0;
    const parts = pieces.map((p) => {
      const triangleCount = p.front.getAttribute("position").count / 3;
      const entry = {
        id: p.id,
        firstTriangle,
        triangleCount,
        explodeWithParent: true,
      };
      firstTriangle += triangleCount;
      p.front.dispose();
      p.edge.dispose();
      return entry;
    });
    return { front, edge, parts };
  }, [part, stage]);
  useEffect(
    () => () => {
      model.front.dispose();
      model.edge.dispose();
    },
    [model],
  );
  if (stage < 0.6) return null;
  return (
    <group
      name={`boxhouse-${part}-stickers`}
      userData={{ parts: model.parts, explodeWithParent: true }}
    >
      <mesh
        name={`${part}-sticker-print`}
        geometry={model.front}
        userData={{ parts: model.parts, explodeWithParent: true }}
      >
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
      <mesh
        name={`${part}-sticker-paper-edges`}
        geometry={model.edge}
        userData={{ explodeWithParent: true }}
      >
        <meshStandardMaterial
          color="#fffaf0"
          roughness={0.9}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
