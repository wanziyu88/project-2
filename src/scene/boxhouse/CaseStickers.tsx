import "./sticker-controls.css";
import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createPlacementConstraint,
  readPlacements,
  STICKER_STORAGE,
  RESET_STICKERS,
  type Placements,
  type Point,
} from "./stickerPlacement";
import { stickerColorShader } from "./stickerColors";
import { StickerPeel, type PeelHandle } from "./StickerPeel";
import { useLoader, type ThreeEvent } from "@react-three/fiber";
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
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Vec3 } from "./boxHouseConfig";
import contours from "./assets/sticker-contours.json";
import sourceUrl from "./assets/sticker-reference.png";

/** Original artwork remains the shared source; print colors are mapped in the material. */
export function useStickerAtlas() {
  const texture = useLoader(TextureLoader, sourceUrl);
  return useMemo(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [texture]);
}

export type Sticker = {
  id: number;
  at: Vec3;
  size: [number, number];
  rotation: Vec3;
  early?: boolean;
};
export const lid: Sticker[] = [
  ...[0, 1, 2, 3].map((id, i) => ({
    id,
    at: [-2.05, 0.323, [0.48, 1.35, 2.2, 3.05][i]] as Vec3,
    size: [0.82, 0.7] as [number, number],
    rotation: [-Math.PI / 2, 0, [-0.1, 0.08, -0.07, 0.09][i]] as Vec3,
    early: i < 3,
  })),
  ...[4, 6, 7, 10].map((id, i) => ({
    id,
    at: [2.04, 0.323, [0.48, 1.35, 2.2, 3.05][i]] as Vec3,
    size: [0.82, 0.7] as [number, number],
    rotation: [-Math.PI / 2, 0, [0.08, -0.08, 0.06, -0.07][i]] as Vec3,
    early: i < 3,
  })),
  ...[9, 11].map((id, i) => ({
    id,
    at: [-0.66 + i * 1.25, 0.323, 0.3] as Vec3,
    size: [0.94, 0.42] as [number, number],
    rotation: [-Math.PI / 2, 0, i ? 0.05 : -0.05] as Vec3,
  })),
  ...[14, 21].map((id, i) => ({
    id,
    at: [-0.66 + i * 1.25, 0.323, 3.31] as Vec3,
    size: [0.94, 0.42] as [number, number],
    rotation: [-Math.PI / 2, 0, i ? -0.04 : 0.04] as Vec3,
  })),
];
const base: Sticker[] = [
  ...[12, 15, 22].map((id, i) => ({
    id,
    at: [[-1.05, 1.02, 2.2][i], 0.57, 1.823] as Vec3,
    size: [0.52, 0.55] as [number, number],
    rotation: [0, 0, i ? 0.07 : -0.08] as Vec3,
    early: i < 2,
  })),
  ...[-1, 1].flatMap((side) =>
    (side < 0 ? [5, 8, 13, 16] : [17, 18, 19, 20]).map((id, i) => ({
      id,
      at: [side * 2.623, 0.58, [-1.25, -0.42, 0.42, 1.25][i]] as Vec3,
      size: [0.65, 0.64] as [number, number],
      rotation: [0, (side * Math.PI) / 2, i % 2 ? 0.06 : -0.06] as Vec3,
    })),
  ),
];

/** Each contour is a real thin paper model; face UVs sample the untouched atlas. */
function buildSticker(s: Sticker, localOnly = false) {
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
  front.setAttribute(
    "stickerId",
    new Float32BufferAttribute(
      new Float32Array(front.attributes.position.count).fill(s.id),
      1,
    ),
  );
  faces.forEach((g) => g.dispose());
  const edge = new BufferGeometry();
  edge.setAttribute("position", new Float32BufferAttribute(edges, 3));
  edge.computeVertexNormals();
  const matrix = new Matrix4().makeRotationFromEuler(new Euler(...s.rotation));
  for (const g of [front, edge]) {
    if (!localOnly) {
      g.applyMatrix4(matrix);
      g.translate(...s.at);
    }
  }
  return { front, edge, id: item.id };
}

export function CaseStickers({
  part,
  stage,
  texture,
  motionEnabled = true,
  ready = () => true,
  showPositionControls = false,
}: {
  part: "lid" | "base";
  stage: number;
  texture: Texture;
  motionEnabled?: boolean;
  ready?: () => boolean;
  showPositionControls?: boolean;
}) {
  const [selectedSticker, setSelectedSticker] = useState(lid[0].id);
  const [placementNotice, setPlacementNotice] = useState("");
  const [positions, setPositions] = useState<Placements>(readPlacements);
  const constraints = useMemo(
    () => new Map(lid.map((s) => [s.id, createPlacementConstraint(s)])),
    [],
  );
  const defaults = useMemo(
    () =>
      Object.fromEntries(
        lid.map((s) => {
          const rule = constraints.get(s.id)!;
          const original: Point = [s.at[0], s.at[2]];
          if (rule.valid(original)) return [s.id, original];
          // Only adjust an initially unsafe placement by the nearest legal displacement.
          for (let radius = 0.01; radius < 1; radius += 0.01)
            for (let j = 0; j < 72; j++) {
              const p: Point = [
                original[0] + radius * Math.cos((j * Math.PI) / 36),
                original[1] + radius * Math.sin((j * Math.PI) / 36),
              ];
              if (rule.valid(p)) return [s.id, p];
            }
          return [s.id, original];
        }),
      ),
    [constraints],
  );
  const placed = useMemo(
    () =>
      (part === "lid" ? lid : base).map((s) => {
        if (part !== "lid") return s;
        const saved = positions[s.id];
        const at =
          saved && constraints.get(s.id)!.valid(saved.at)
            ? saved.at
            : defaults[s.id];
        return {
          ...s,
          at: [
            at[0],
            s.at[1] + Math.min(saved?.order || 0, 1000) * 0.00001,
            at[1],
          ] as Vec3,
        };
      }),
    [part, positions, constraints, defaults],
  );
  const [active, setActive] = useState<{
    sticker: Sticker;
    point: Vector3;
    press?: ThreeEvent<PointerEvent>;
  } | null>(null);
  const handle = useRef<PeelHandle | null>(null);
  useEffect(() => {
    const reset = () => {
      setActive(null);
      setPositions({});
      try {
        localStorage.removeItem(STICKER_STORAGE);
      } catch {
        /* private mode */
      }
    };
    window.addEventListener(RESET_STICKERS, reset);
    return () => window.removeEventListener(RESET_STICKERS, reset);
  }, []);
  const commit = (id: number, at: Point) => {
    setPositions((previous) => {
      const next = {
        ...previous,
        [id]: {
          at,
          order:
            Math.max(0, ...Object.values(previous).map((p) => p.order)) + 1,
        },
      };
      try {
        localStorage.setItem(
          STICKER_STORAGE,
          JSON.stringify({ version: 1, positions: next }),
        );
      } catch {
        /* session placement remains usable */
      }
      return next;
    });
  };
  function nudge(direction: Point) {
    if (!ready()) {
      setPlacementNotice("Wait for the lid to stop moving.");
      return;
    }
    const sticker = placed.find((s) => s.id === selectedSticker);
    if (!sticker) {
      setPlacementNotice("This sticker unlocks later. Select another one.");
      return;
    }
    const from: Point = [sticker.at[0], sticker.at[2]];
    const next = constraints
      .get(sticker.id)!
      .move(from, [from[0] + direction[0], from[1] + direction[1]]);
    setActive(null);
    commit(sticker.id, next);
    setPlacementNotice(
      Math.hypot(next[0] - from[0], next[1] - from[1]) < 0.001
        ? "Sticker reached an edge."
        : "Sticker position saved.",
    );
  }
  const layouts = placed.filter((s) => stage === 1 || s.early);
  const activate = (e: ThreeEvent<PointerEvent>, pressed = false) => {
    e.stopPropagation();
    if (!ready() || active) return;
    if (e.buttons && !pressed) {
      handle.current?.move(e);
      return;
    }
    const hit = model.parts.find(
      (p) =>
        (e.faceIndex ?? -1) >= p.firstTriangle &&
        (e.faceIndex ?? -1) < p.firstTriangle + p.triangleCount,
    );
    const sticker = layouts.find((s) => contours[s.id].id === hit?.id);
    if (sticker)
      setActive({
        sticker,
        point: e.point.clone(),
        press: pressed ? e : undefined,
      });
  };
  const activeHit = useMemo(
    () => (active ? buildSticker(active.sticker, true) : null),
    [active?.sticker],
  );
  useEffect(
    () => () => {
      activeHit?.front.dispose();
      activeHit?.edge.dispose();
    },
    [activeHit],
  );
  useEffect(() => {
    setActive(null);
  }, [stage]);
  const model = useMemo(() => {
    const pieces = placed
      .filter((s) => (stage === 1 || s.early) && s.id !== active?.sticker.id)
      .map((s) => buildSticker(s));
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
  }, [placed, stage, active?.sticker.id]);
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
        onPointerMove={activate}
        onPointerDown={(e) => activate(e, true)}
        onPointerUp={(e) => {
          e.stopPropagation();
          handle.current?.up(e);
        }}
        onClick={(e) => e.stopPropagation()}
        geometry={model.front}
        userData={{ parts: model.parts, explodeWithParent: true }}
      >
        <meshBasicMaterial
          map={texture}
          onBeforeCompile={(shader) => {
            shader.vertexShader =
              "attribute float stickerId; varying float vStickerId;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\nvStickerId = stickerId;",
              );
            shader.fragmentShader =
              "varying float vStickerId;\n" +
              stickerColorShader +
              shader.fragmentShader.replace(
                "#include <map_fragment>",
                "#include <map_fragment>\ndiffuseColor.rgb = stickerColor(diffuseColor.rgb, vStickerId);",
              );
          }}
          customProgramCacheKey={() => "boxhouse-sticker-palette-v1"}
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
      {part === "lid" && showPositionControls && (
        <Html
          fullscreen
          style={{ pointerEvents: "none" }}
          zIndexRange={[12, 10]}
        >
          <details
            className="sticker-position-controls"
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              const directions: Record<string, Point> = {
                ArrowLeft: [-0.04, 0],
                ArrowRight: [0.04, 0],
                ArrowUp: [0, -0.04],
                ArrowDown: [0, 0.04],
              };
              if (e.target instanceof HTMLButtonElement && directions[e.key]) {
                e.preventDefault();
                nudge(directions[e.key]);
              }
            }}
          >
            <summary>Arrange Lid Stickers</summary>
            <label>
              Choose Sticker
              <select
                value={selectedSticker}
                onChange={(e) => setSelectedSticker(Number(e.target.value))}
              >
                {layouts.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sticker {s.id + 1}
                  </option>
                ))}
              </select>
            </label>
            <div role="group" aria-label="Move selected sticker">
              {(
                [
                  ["Move left", [-0.04, 0]],
                  ["Move up", [0, -0.04]],
                  ["Move down", [0, 0.04]],
                  ["Move right", [0.04, 0]],
                ] as [string, Point][]
              ).map(([label, direction]) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => nudge(direction)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p role="status">
              {placementNotice ||
                "Use the buttons or arrow keys to move stickers around the window."}
            </p>
          </details>
        </Html>
      )}
      {active && activeHit && (
        <StickerPeel
          key={active.sticker.id}
          sticker={active.sticker}
          texture={texture}
          hitGeometry={activeHit.front}
          handle={handle}
          initialPoint={active.point}
          initialPress={active.press}
          motionEnabled={motionEnabled}
          ready={ready}
          placement={
            part === "lid" ? constraints.get(active.sticker.id) : undefined
          }
          onPlace={
            part === "lid" ? (at) => commit(active.sticker.id, at) : undefined
          }
          onRest={() => setActive(null)}
        />
      )}
    </group>
  );
}
