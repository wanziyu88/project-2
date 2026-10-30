import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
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
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildPlotParts, type Part, type Shape } from "./forestAssets";
import { ForestProximity, type ProximityValues } from "./ForestProximity";
import { ForestSelection } from "./ForestSelection";
import { introSchedule, type IntroUnit } from "./forestIntro";
import { forestWind } from "./forestPresentation";
import { ForestGrid } from "./ForestGrid";
import { growthScale, impactStyle } from "./forestPresentation";
import { plotCenter, type ForestMemory } from "./forestState";

const windAxis = new Vector3(0, 0, 1);
export const geometry = {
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
type AnimationState = {
  elapsed: number;
  delays: Map<string, number>;
  born: string | null;
  birth: number;
  cancelled: boolean;
  windId: string | null;
  wind: number;
  strength: number;
  proximity: MutableRefObject<ProximityValues>;
};
function PartBatch({
  shape,
  parts,
  animation,
}: {
  shape: Shape;
  parts: Part[];
  animation: MutableRefObject<AnimationState>;
}) {
  const mesh = useRef<InstancedMesh>(null),
    animated = useRef(false);
  const dummy = useMemo(() => new Object3D(), []),
    color = useMemo(() => new Color(), []);
  function matrix(p: Part, factor = 1) {
    dummy.position.set(...p.p);
    dummy.quaternion.set(...p.q);
    dummy.scale.set(...p.s);
    if (factor !== 1 && p.intro) {
      const pivot = p.intro.pivot;
      dummy.position.set(
        pivot[0] + (p.p[0] - pivot[0]) * factor,
        pivot[1] + (p.p[1] - pivot[1]) * factor,
        pivot[2] + (p.p[2] - pivot[2]) * factor,
      );
      dummy.scale.multiplyScalar(factor);
    }
    const proximity = animation.current.proximity.current.get(p.id)?.scale ?? 1;
    if (proximity !== 1) {
      const pivot = (p as Part & { pivot: [number, number] }).pivot;
      dummy.position.x = pivot[0] + (dummy.position.x - pivot[0]) * proximity;
      dummy.position.z = pivot[1] + (dummy.position.z - pivot[1]) * proximity;
      dummy.position.y *= proximity;
      dummy.scale.multiplyScalar(proximity);
    }
    if (p.plantRoot && p.id === animation.current.windId) {
      const root = p.plantRoot,
        angle = animation.current.wind,
        c = Math.cos(angle),
        si = Math.sin(angle);
      const x = dummy.position.x - root[0],
        y = dummy.position.y - root[1];
      dummy.position.x = root[0] + x * c - y * si;
      dummy.position.y = root[1] + x * si + y * c;
      dummy.rotateOnWorldAxis(windAxis, angle);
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
  useFrame(() => {
    if (!mesh.current) return;
    const a = animation.current;
    const active =
      (!a.cancelled && a.elapsed < 2.3) ||
      (!!a.born && a.birth < 0.65) ||
      a.strength > 0.0001 ||
      [...a.proximity.current.values()].some(
        (v) => Math.abs(v.scale - 1) > 0.00001,
      );
    if (!active && !animated.current) return;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i],
        delay = a.delays.get(part.intro?.unit ?? part.id);
      let factor = 1;
      if (!a.cancelled && delay !== undefined)
        factor = growthScale((a.elapsed - delay) / 0.65);
      if (part.id === a.born) factor = growthScale(a.birth / 0.65);
      mesh.current.setMatrixAt(i, matrix(part, factor));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    animated.current = active;
  }, -1);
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
/** Reusable R3F contents only: the host owns Canvas, camera, records and persistence. */
export function PersonalForestScene({
  embedded = false,
  records,
  origin,
  center,
  viewWidth,
  selectedId,
  hoveredId,
  bornId,
  proximityValues,
  overviewActive = true,
  detailActive = false,
  motion = true,
  highlightIds,
  onStats,
  introCancelled,
}: {
  embedded?: boolean;
  introCancelled: MutableRefObject<boolean>;
  records: ForestMemory[];
  origin: [number, number];
  center: [number, number];
  viewWidth: number;
  selectedId: string | null;
  hoveredId: string | null;
  bornId: string | null;
  proximityValues: MutableRefObject<ProximityValues>;
  overviewActive?: boolean;
  detailActive?: boolean;
  motion?: boolean;
  highlightIds?: ReadonlySet<string>;
  onStats?: (s: ForestStats) => void;
}) {
  const animation = useRef<AnimationState>({
    elapsed: 0,
    delays: new Map(),
    born: null,
    birth: 1,
    cancelled: false,
    windId: null,
    wind: 0,
    strength: 0,
    proximity: proximityValues,
  });
  const { camera } = useThree();
  const initialized = useRef(false);
  useLayoutEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const units = new Map<string, IntroUnit>();
    for (const r of records) {
      const [x, z] = plotCenter(r);
      for (const part of partsFor(r, true)) {
        if (!part.intro || units.has(part.intro.unit)) continue;
        const anchor = new Vector3(
          x - origin[0] + part.intro.pivot[0],
          part.intro.pivot[1],
          z - origin[1] + part.intro.pivot[2],
        ).project(camera);
        units.set(part.intro.unit, {
          id: part.intro.unit,
          task: r.id,
          x: anchor.x,
          ground: part.intro.ground,
        });
      }
    }
    animation.current.delays = introSchedule([...units.values()]);
  }, []);
  useFrame((_, dt) => {
    const a = animation.current;
    const target = motion && detailActive && !document.hidden ? 1 : 0;
    if (a.windId !== selectedId) {
      a.strength = 0;
      a.windId = selectedId;
    }
    a.strength += (target - a.strength) * Math.min(1, dt * 12);
    if (!motion) a.strength = 0;
    a.wind = forestWind(a.elapsed, a.strength);
    if (!document.hidden) {
      a.elapsed += Math.min(dt, 0.05);
      a.birth += Math.min(dt, 0.05);
    }
    if (a.born !== bornId) {
      a.born = bornId;
      a.birth = 0;
    }
    if (introCancelled.current || !motion) a.cancelled = true;
    if (!motion) a.birth = 1;
  }, -2);
  const signature = records.map((r) => r.id + ":" + r.impact).join("|");
  const detailed = viewWidth < 19;
  const lodX = Math.round(center[0]),
    lodZ = Math.round(center[1]);
  const batches = useMemo(() => {
    const grouped = {} as Record<Shape, Part[]>;
    for (const shape of Object.keys(geometry) as Shape[]) grouped[shape] = [];
    for (const r of records) {
      if (r.id === selectedId) continue;
      const [cx, cz] = plotCenter(r);
      const near =
        detailed &&
        (records.length < 45 || Math.hypot(cx - lodX, cz - lodZ) < 3.2);
      for (const part of partsFor(r, near)) {
        const shape = !near && part.shape === "crown" ? "rock" : part.shape;
        const rendered = {
          ...part,
          shape,
          intro: part.intro
            ? {
                ...part.intro,
                pivot: [
                  part.intro.pivot[0] + cx - origin[0],
                  part.intro.pivot[1],
                  part.intro.pivot[2] + cz - origin[1],
                ] as [number, number, number],
              }
            : undefined,
          plantRoot: part.plantRoot
            ? ([
                part.plantRoot[0] + cx - origin[0],
                part.plantRoot[1],
                part.plantRoot[2] + cz - origin[1],
              ] as [number, number, number])
            : undefined,
          pivot: [cx - origin[0], cz - origin[1]],
          p: [
            part.p[0] + cx - origin[0],
            part.p[1],
            part.p[2] + cz - origin[1],
          ] as [number, number, number],
        };
        grouped[shape].push(rendered);
      }
    }
    return grouped;
  }, [signature, origin[0], origin[1], detailed, lodX, lodZ, selectedId]);
  const cx = center[0] - origin[0],
    cz = center[1] - origin[1];
  const lightTarget = useMemo(() => new Object3D(), []);
  lightTarget.position.set(cx, 0, cz);
  lightTarget.updateMatrixWorld();
  return (
    <>
      {!embedded && <color attach="background" args={["#f2f5ec"]} />}
      <ambientLight intensity={0.75} />
      <hemisphereLight args={[embedded ? "#f5fffc" : "#fffce9", embedded ? "#a3c7be" : "#90a68f", 1.45]} />
      <directionalLight
        position={[cx - 6, 11, cz + 7]}
        target={lightTarget}
        intensity={2.4}
        color={embedded ? "#fffaf2" : "#fff4d9"}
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
        {embedded ? <shadowMaterial color="#345e52" transparent opacity={0.13} /> : <meshStandardMaterial color="#eef2e6" roughness={1} />}
      </mesh>
      <ForestProximity
        records={records}
        origin={origin}
        enabled={motion && overviewActive && !selectedId}
        values={proximityValues}
      />
      <ForestGrid center={center} origin={origin} />
      {(Object.keys(batches) as Shape[]).map((shape) =>
        batches[shape].length ? (
          <PartBatch
            key={shape}
            shape={shape}
            parts={batches[shape]}
            animation={animation}
          />
        ) : null,
      )}
      <ForestSelection
        geometry={geometry}
        target={records.find((r) => r.id === selectedId) ?? null}
        origin={origin}
        animation={animation}
        selected={!!selectedId}
      />
      <Meter visible={records.length} onStats={onStats} motion={motion} />
    </>
  );
}
