import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  SphereGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Color,
  Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildPlotParts, type Part, type Shape } from "./forestAssets";
import { plotCenter, type ForestMemory } from "./forestState";

const geometry = {
  box: new RoundedBoxGeometry(1, 1, 1, 1, 0.025),
  trunk: new CylinderGeometry(0.39, 0.5, 1, 7),
  cone: new ConeGeometry(0.5, 1, 8),
  crown: new IcosahedronGeometry(1, 1),
  rock: new DodecahedronGeometry(1, 0),
  leaf: new OctahedronGeometry(1, 0),
  cap: new SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  water: new BoxGeometry(1, 1, 1),
};
const material = new MeshStandardMaterial({
  color: "white",
  roughness: 0.94,
  flatShading: true,
});
const waterMaterial = new MeshStandardMaterial({
  color: "white",
  roughness: 0.35,
  metalness: 0.06,
});
const leafMaterial = material.clone();
const breeze = { value: 0 };
leafMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.forestBreeze = breeze;
  shader.vertexShader = "uniform float forestBreeze;\n" + shader.vertexShader;
  shader.vertexShader = shader.vertexShader.replace(
    "#include <begin_vertex>",
    "#include <begin_vertex>\n transformed.x += sin(forestBreeze + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) * 0.016 * max(position.y, 0.0);",
  );
};
const cache = new Map<ForestMemory, { full: Part[]; far: Part[] }>();
function partsFor(r: ForestMemory, detail: boolean) {
  // Bounded cache is only an optimization; deterministic reconstruction survives eviction.
  if (cache.size > 700) cache.clear();
  let hit = cache.get(r);
  if (!hit) {
    hit = { full: buildPlotParts(r, true), far: buildPlotParts(r, false) };
    cache.set(r, hit);
  }
  return detail ? hit.full : hit.far;
}
function PartBatch({
  shape,
  parts,
  bornId,
  motion,
}: {
  shape: Shape;
  parts: Part[];
  bornId: string | null;
  motion: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null),
    start = useRef(0),
    lastBorn = useRef<string | null>(null);
  const dummy = useMemo(() => new Object3D(), []),
    color = useMemo(() => new Color(), []);
  function matrix(p: Part, factor = 1) {
    dummy.position.set(...p.p);
    dummy.quaternion.set(...p.q);
    dummy.scale.set(...p.s);
    if (factor < 1) {
      dummy.position.y *= factor;
      dummy.scale.y *= factor;
    }
    dummy.updateMatrix();
    return dummy.matrix;
  }
  useLayoutEffect(() => {
    if (!mesh.current) return;
    for (let i = 0; i < parts.length; i++) {
      mesh.current.setMatrixAt(i, matrix(parts[i]));
      mesh.current.setColorAt(i, color.set(parts[i].color));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [parts]);
  useFrame((_, dt) => {
    if (lastBorn.current !== bornId) {
      lastBorn.current = bornId;
      start.current = 0;
    }
    if (!bornId || start.current >= 0.8 || !mesh.current) return;
    start.current = motion ? Math.min(0.8, start.current + dt) : 0.8;
    const t = start.current / 0.8,
      factor = 0.06 + 0.94 * (1 - Math.pow(1 - t, 3));
    for (let i = 0; i < parts.length; i++)
      if (parts[i].id === bornId)
        mesh.current.setMatrixAt(i, matrix(parts[i], factor));
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[
        geometry[shape],
        shape === "water"
          ? waterMaterial
          : shape === "crown" || shape === "leaf"
            ? leafMaterial
            : material,
        parts.length,
      ]}
      castShadow={shape !== "water"}
      receiveShadow
      frustumCulled={false}
      dispose={null}
    />
  );
}
export type ForestStats = {
  fps: number;
  calls: number;
  triangles: number;
  visible: number;
};
function Meter({
  onStats,
  visible,
  motion,
}: {
  onStats?: (s: ForestStats) => void;
  visible: number;
  motion: boolean;
}) {
  const sample = useRef({ frames: 0, elapsed: 0, phase: 0 });
  useFrame(({ gl }, dt) => {
    const s = sample.current;
    s.frames++;
    s.elapsed += dt;
    if (motion) s.phase += Math.min(0.05, dt);
    breeze.value = motion ? s.phase : 0;
    if (s.elapsed >= 1) {
      onStats?.({
        fps: Math.round(s.frames / s.elapsed),
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        visible,
      });
      s.frames = 0;
      s.elapsed = 0;
    }
  });
  return null;
}
function Outline({
  r,
  origin,
  color,
}: {
  r: ForestMemory;
  origin: [number, number];
  color: string;
}) {
  const [x, z] = plotCenter(r),
    w = r.plot.w - 0.04,
    d = r.plot.d - 0.04,
    y = r.plot.height + 0.048;
  return (
    <group position={[x - origin[0], y, z - origin[1]]}>
      {[-1, 1].map((n) => (
        <group key={n}>
          <mesh position={[0, 0, (n * d) / 2]}>
            <boxGeometry args={[w, 0.015, 0.022]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[(n * w) / 2, 0, 0]}>
            <boxGeometry args={[0.022, 0.015, d]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
/** Reusable R3F contents only: the host owns Canvas, camera, records and persistence. */
export function PersonalForestScene({
  records,
  origin,
  center,
  viewWidth,
  selectedId,
  hoveredId,
  bornId,
  motion = true,
  highlightIds,
  onStats,
}: {
  records: ForestMemory[];
  origin: [number, number];
  center: [number, number];
  viewWidth: number;
  selectedId: string | null;
  hoveredId: string | null;
  bornId: string | null;
  motion?: boolean;
  highlightIds?: ReadonlySet<string>;
  onStats?: (s: ForestStats) => void;
}) {
  const signature = records.map((r) => r.id).join("|");
  const detailed = viewWidth < 19;
  const lodX = Math.round(center[0]),
    lodZ = Math.round(center[1]);
  const batches = useMemo(() => {
    const grouped = {} as Record<Shape, Part[]>;
    for (const shape of Object.keys(geometry) as Shape[]) grouped[shape] = [];
    for (const r of records) {
      const [cx, cz] = plotCenter(r);
      const near =
        detailed &&
        (records.length < 45 || Math.hypot(cx - lodX, cz - lodZ) < 3.2);
      for (const part of partsFor(r, near)) {
        const shape = !near && part.shape === "crown" ? "rock" : part.shape;
        grouped[shape].push({
          ...part,
          shape,
          p: [
            part.p[0] + cx - origin[0],
            part.p[1],
            part.p[2] + cz - origin[1],
          ],
        });
      }
    }
    return grouped;
  }, [signature, origin[0], origin[1], detailed, lodX, lodZ]);
  const cx = center[0] - origin[0],
    cz = center[1] - origin[1];
  const lightTarget = useMemo(() => new Object3D(), []);
  lightTarget.position.set(cx, 0, cz);
  lightTarget.updateMatrixWorld();
  return (
    <>
      <color attach="background" args={["#f2f5ec"]} />
      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#fffce9", "#90a68f", 1.45]} />
      <directionalLight
        position={[cx - 6, 11, cz + 7]}
        target={lightTarget}
        intensity={2.4}
        color="#fff4d9"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
      />
      <directionalLight
        position={[cx + 5, 6, cz - 6]}
        intensity={0.5}
        color="#cce9de"
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, -0.012, cz]}
        receiveShadow
      >
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#eef2e6" roughness={1} />
      </mesh>
      {(Object.keys(batches) as Shape[]).map((shape) =>
        batches[shape].length ? (
          <PartBatch
            key={shape}
            shape={shape}
            parts={batches[shape]}
            bornId={bornId}
            motion={motion}
          />
        ) : null,
      )}
      {records
        .filter(
          (r) =>
            r.id === selectedId ||
            r.id === hoveredId ||
            highlightIds?.has(r.id),
        )
        .map((r) => (
          <Outline
            key={r.id}
            r={r}
            origin={origin}
            color={
              r.id === selectedId
                ? "#00796f"
                : r.id === hoveredId
                  ? "#9c8347"
                  : "#9aa570"
            }
          />
        ))}
      <Meter visible={records.length} onStats={onStats} motion={motion} />
    </>
  );
}
