import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Box3, Matrix4, Quaternion, Float32BufferAttribute,
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  SphereGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  Color,
  Object3D,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Billboard } from "@react-three/drei";
import { HOME_TERRACE_HEIGHT, buildHomePlotParts, buildPlotParts, type Part, type Shape } from "./forestAssets";
import { ForestProximity, type ProximityValues } from "./ForestProximity";
import { ForestSelection } from "./ForestSelection";
import { introSchedule, type IntroUnit } from "./forestIntro";
import { forestWind } from "./forestPresentation";
import type { Group } from "three";
import type { Companion } from "@/types";
import { CompanionBody } from "../CompanionBody";
import { ForestGrid } from "./ForestGrid";
import { growthScale, impactStyle } from "./forestPresentation";
import { plotCenter, type ForestMemory } from "./forestState";

const windAxis = new Vector3(0, 0, 1);
function makeTileGeometry(low: Color, high: Color) {
  const box = new BoxGeometry(1, 1, 1);
  const positions = box.attributes.position;
  const colors: number[] = [];
  const tint = new Color();
  for (let i = 0; i < positions.count; i++) {
    const t = (positions.getX(i) - positions.getZ(i) + 1) * .5;
    tint.copy(low).lerp(high, t);
    colors.push(tint.r / high.r, tint.g / high.g, tint.b / high.b);
  }
  box.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return box;
}

export const geometry = {
  tile: makeTileGeometry(new Color("#89e9d4"), new Color("#b1e9e4")),
  pinkTile: makeTileGeometry(new Color("#ffaedd"), new Color("#ffd9fc")),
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
const tileMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const homeCache = new WeakMap<ForestMemory, { full: Part[]; far: Part[] }>();
const cache = new Map<ForestMemory, { full: Part[]; far: Part[] }>();
function partsFor(r: ForestMemory, detail: boolean, home = false) {
  if (home) {
    let parts = homeCache.get(r);
    if (!parts) {
      parts = { full: buildHomePlotParts(r, true), far: buildHomePlotParts(r, false) };
      homeCache.set(r, parts);
    }
    return detail ? parts.full : parts.far;
  }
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
  introEnd: number;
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
        shape === "tile" || shape === "pinkTile" ? tileMaterial : shape === "water"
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
type PetSite = { id: string; x: number; y: number; z: number; cx: number; cz: number };

function ForestPet({ pet, records, origin, animation, motion, paused }: {
  pet: Companion;
  records: ForestMemory[];
  origin: [number, number];
  animation: MutableRefObject<AnimationState>;
  motion: boolean;
  paused: boolean;
}) {
  const ref = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  const travel = useRef({ from: "", to: "", time: 0, height: .45, duration: .8 });
  const terrain = useMemo(() => {
    const sites: PetSite[] = [];
    const obstacles: Box3[] = [];
    for (const record of records) {
      const [cx, cz] = plotCenter(record);
      const h = impactStyle(record).height * HOME_TERRACE_HEIGHT + .008;
      const local = partsFor(record, true, true).slice(3).filter((part) => part.shape !== "tile" && part.shape !== "pinkTile").map((part) => {
        const mesh = geometry[part.shape];
        if (!mesh.boundingBox) mesh.computeBoundingBox();
        return mesh.boundingBox!.clone().applyMatrix4(new Matrix4().compose(
          new Vector3(...part.p), new Quaternion(...part.q), new Vector3(...part.s),
        ));
      });
      for (const box of local)
        obstacles.push(box.clone().expandByScalar(.12).translate(new Vector3(cx, 0, cz)));
      const candidates = [[.31,.31],[-.31,.31],[.31,-.31],[-.31,-.31],[0,.33],[.33,0]];
      for (const [dx, dz] of candidates) {
        const x = dx * record.plot.w, z = dz * record.plot.d;
        if (local.some((box) => box.max.y > h && box.clone().expandByScalar(.14).containsPoint(new Vector3(x, h + .12, z)))) continue;
        sites.push({ id: record.id, x: cx + x, y: h, z: cz + z, cx, cz });
        break;
      }
    }
    return { sites, obstacles };
  }, [records]);
  useFrame((_, dt) => {
    const group = ref.current;
    if (!group) return;
    const a = animation.current;
    group.visible = !paused && (a.cancelled || a.elapsed > a.introEnd);
    if (shadow.current) shadow.current.visible = group.visible;
    if (!group.visible) return;
    const { sites, obstacles } = terrain;
    const state = travel.current;
    const from = sites.find((site) => site.id === state.from) ?? sites[0];
    if (!from) {
      group.position.set(-origin[0], .108, -origin[1]);
      if (shadow.current) shadow.current.position.set(-origin[0], .012, -origin[1]);
      return;
    }
    state.from = from.id;
    let to = sites.find((site) => site.id === state.to);
    if (motion) state.time += Math.min(dt, .05);
    if (to && state.time >= state.duration) {
      state.from = to.id;
      state.to = "";
      state.time = 0;
      return;
    }
    if (!to && state.time > 1.8) {
      state.time = 0;
      const near = sites.filter((site) => site.id !== from.id)
        .sort((one, two) => Math.hypot(one.x - from.x, one.z - from.z) - Math.hypot(two.x - from.x, two.z - from.z));
      for (const next of near.slice(0, 5)) {
        if (Math.hypot(next.x - from.x, next.z - from.z) > 5) continue;
        const clear = [.5, .85, 1.2].find((height) => {
          for (let i = 1; i < 20; i++) {
            const t = i / 20;
            const point = new Vector3(from.x + (next.x - from.x) * t,
              from.y + (next.y - from.y) * t + 4 * height * t * (1 - t) + .13,
              from.z + (next.z - from.z) * t);
            if (obstacles.some((box) => box.containsPoint(point))) return false;
          }
          return true;
        });
        if (!clear) continue;
        to = next; state.to = next.id; state.height = clear; break;
      }
    }
    const position = (site: PetSite) => {
      const scale = a.proximity.current.get(site.id)?.scale ?? 1;
      return new Vector3(site.cx + (site.x - site.cx) * scale, site.y * scale, site.cz + (site.z - site.cz) * scale);
    };
    const t = to && motion ? Math.min(1, state.time / state.duration) : 0;
    const point = position(from);
    if (to) point.lerp(position(to), t);
    const bounce = !motion ? 0 : to ? 4 * state.height * t * (1 - t) : sites.length === 1 ? .05 * Math.max(0, Math.sin(state.time * 5)) : 0;
    const stretch = to && motion ? Math.sin(t * Math.PI * 2) * .10 : 0;
    group.position.set(point.x - origin[0], point.y + bounce + .10 * (1 + stretch), point.z - origin[1]);
    if (shadow.current) {
      shadow.current.position.set(point.x - origin[0], point.y + .016, point.z - origin[1]);
      shadow.current.scale.setScalar(1 - Math.min(.28, bounce * .34));
    }
    group.scale.set(.55 * (1 - stretch * .6), .55 * (1 + stretch), .55 * (1 - stretch * .6));
  });
  return <>
    <group ref={shadow} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[.17, .10, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#58bdb4" transparent opacity={.52} depthWrite={false} />
      </mesh>
    </group>
    <group ref={ref} scale={.55} visible={false}><Billboard><CompanionBody pet={pet} jelly /></Billboard></group>
  </>;
}

export function PersonalForestScene({
  embedded = false,
  pet,
  petPaused = false,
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
  pet?: Companion;
  petPaused?: boolean;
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
    introEnd: 0,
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
      for (const part of partsFor(r, true, embedded)) {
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
    animation.current.introEnd = Math.max(0, ...animation.current.delays.values()) + .8;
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
      for (const part of partsFor(r, near, embedded)) {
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
  }, [signature, origin[0], origin[1], detailed, lodX, lodZ, selectedId, embedded]);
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
        intensity={embedded ? 1.65 : 2.4}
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
        {embedded ? <shadowMaterial color="#345e52" transparent opacity={0.11} /> : <meshStandardMaterial color="#eef2e6" roughness={1} />}
      </mesh>
      <ForestProximity
        records={records}
        origin={origin}
        enabled={motion && overviewActive && !selectedId}
        values={proximityValues}
      />
      <ForestGrid center={center} origin={origin} />
      {pet && <ForestPet pet={pet} records={records} origin={origin} animation={animation}
        motion={motion} paused={petPaused} />}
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
        home={embedded}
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
