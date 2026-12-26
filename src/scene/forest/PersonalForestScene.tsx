import { MAP_HEIGHT, mapSurfaceHeight } from "./forestMapLayout";
import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Box3, MathUtils, Matrix4, Quaternion, Float32BufferAttribute,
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
  MeshPhysicalMaterial,
  Color,
  Object3D,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HOME_TERRACE_HEIGHT, buildHomePlotParts, buildPlotParts, type Part, type Shape } from "./forestAssets";
import { ForestProximity, type ProximityValues } from "./ForestProximity";
import { ForestSelection } from "./ForestSelection";
import { introSchedule, type IntroUnit } from "./forestIntro";
import { forestWind } from "./forestPresentation";
import type { Group } from "three";
import type { Companion } from "@/types";
import { CompanionBody } from "../CompanionBody";
import { CompanionHearts, companionHopDuration, companionReactionDuration } from "../CompanionHearts";
import type { ForestPetInteraction } from "./ForestCamera";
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
  trunk: new CylinderGeometry(0.39, 0.5, 1, 16),
  cone: new ConeGeometry(0.5, 1, 24),
  crown: new SphereGeometry(1, 20, 12),
  rock: new DodecahedronGeometry(1, 0),
  leaf: new OctahedronGeometry(1, 0),
  cap: new SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  water: new BoxGeometry(1, 1, 1),
};
const material = new MeshStandardMaterial({
  color: "white",
  roughness: 0.94,
  flatShading: false,
});
const waterMaterial = new MeshStandardMaterial({
  color: "white",
  roughness: 0.35,
  metalness: 0.06,
});
const leafMaterial = material.clone();
const tileMaterial = new MeshPhysicalMaterial({ roughness: .2, transmission: .35, thickness: .12, ior: 1.4, metalness: 0, clearcoat: .35 });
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
  trail: Map<string, number>;
  trailTint: Color;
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
    if (proximity !== 1 && !p.intro?.ground) {
      const pivot = (p as Part & { pivot: [number, number] }).pivot;
      dummy.position.x = pivot[0] + (dummy.position.x - pivot[0]) * proximity;
      dummy.position.z = pivot[1] + (dummy.position.z - pivot[1]) * proximity;
      dummy.position.y = MAP_HEIGHT + (dummy.position.y - MAP_HEIGHT) * proximity;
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
    if(shape === "tile" || shape === "pinkTile") {
      for(let i=0;i<parts.length;i++) {
        const p=parts[i] as Part & {tileKey?:string};
        const stamp=p.tileKey ? a.trail.get(p.tileKey) : undefined;
        const age=stamp===undefined?1:a.elapsed-stamp;
        const mix=age<.1?age/.1:age<.25?1:Math.max(0,1-(age-.25)/.65);
        color.set(p.color).lerp(a.trailTint, mix);
        mesh.current.setColorAt(i,color);
      }
      if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;
      for(const [key,time] of a.trail) if(a.elapsed-time>.9)a.trail.delete(key);
    }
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

function ForestPet({ pet, records, origin, animation, motion, paused, interaction }: {
  pet: Companion; records: ForestMemory[]; origin: [number,number];
  animation: MutableRefObject<AnimationState>; motion: boolean; paused: boolean;
  interaction?: MutableRefObject<ForestPetInteraction | null>;
}) {
  const ref=useRef<Group>(null);
  const facing = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const cameraDirection = useRef(new Vector3());
  const terrain=useMemo(()=>mapTerrain(records),[records]);
  const travel=useRef({from:"",to:"",time:0,previous:""});
  const reaction = useRef(Infinity);
  const heartTime = useRef(Infinity);
  useLayoutEffect(() => {
    if (!interaction || !facing.current) return;
    const target = {
      body: facing.current,
      react: () => {
        if (reaction.current >= companionReactionDuration) reaction.current = 0;
      },
    };
    interaction.current = target;
    return () => {
      if (interaction.current === target) interaction.current = null;
    };
  }, [interaction]);
  useLayoutEffect(() => {
    animation.current.trailTint.set(pet.color);
  }, [animation, pet.color]);
  useFrame(({ camera },dt)=>{
    if(!ref.current || !facing.current || !eyes.current) return;
    const a=animation.current, state=travel.current;
    ref.current.visible=!paused && (a.cancelled || a.elapsed>a.introEnd);
    if (!ref.current.visible) {
      reaction.current = Infinity;
      a.trail.clear();
      return;
    }
    const from=terrain.get(state.from) ?? [...terrain.values()].find(t=>!t.blocked);
    if(!from) return;
    state.from=from.key;
    const step = Math.min(dt, .05);
    if (reaction.current < companionReactionDuration) reaction.current += step * .5;
    heartTime.current = reaction.current * 2;
    const reacting = reaction.current < companionReactionDuration;
    if (motion && !reacting) state.time += step;
    if (motion && !reacting && !terrain.has(state.to)) {
      const options=[...terrain.values()].filter(t=>!t.blocked && Math.abs(t.x-from.x)+Math.abs(t.z-from.z)<.51 && t.key!==from.key);
      const candidates=options.filter(t=>t.key!==state.previous);
      const next=(candidates.length?candidates:options)[Math.floor(Math.random()*(candidates.length||options.length))];
      if(next) state.to=next.key;
    }
    const to = terrain.get(state.to);
    const t = to ? MathUtils.clamp((state.time - .45) / .55, 0, 1) : 0;
    const rotation = facing.current.rotation;
    if (motion && reacting) {
      const view = camera.getWorldDirection(cameraDirection.current);
      const turn = Math.atan2(-view.x, -view.z) - rotation.y;
      rotation.y = MathUtils.damp(rotation.y, rotation.y + Math.atan2(Math.sin(turn), Math.cos(turn)), 14, dt);
    } else if (motion && to) {
      const turn = Math.atan2(to.x - from.x, to.z - from.z) - rotation.y;
      const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
      rotation.y = MathUtils.damp(rotation.y, rotation.y + shortestTurn, 14, dt);
    } else if (!motion) {
      const view = camera.getWorldDirection(cameraDirection.current);
      rotation.y = Math.atan2(-view.x, -view.z);
    }
    const view = camera.getWorldDirection(cameraDirection.current);
    // Eyes are opaque meshes, so hide them behind the transmissive body.
    eyes.current.visible = Math.sin(rotation.y) * view.x + Math.cos(rotation.y) * view.z < 0;
    const x=from.x+((to?.x??from.x)-from.x)*t, z=from.z+((to?.z??from.z)-from.z)*t;
    const y=from.y+((to?.y??from.y)-from.y)*t;
    if (motion && !reacting && t > 0 && to) a.trail.set(t < .5 ? from.key : to.key, a.elapsed);
    // Stretch in flight, then squash and settle with a damped landing rebound.
    const stretch = t > 0 ? .16 * Math.sin(t * Math.PI) : -.16 * Math.exp(-9 * state.time) * Math.cos(20 * state.time);
    const sy = 1 + stretch, sx = 1 / Math.sqrt(sy);
    ref.current.scale.set(.55 * sx, .55 * sy, .55 * sx);
    const jumpPhase = reaction.current / companionHopDuration;
    const jump = motion && jumpPhase < 2 ? Math.abs(Math.sin(jumpPhase * Math.PI)) * .23 : 0;
    ref.current.position.set(x-origin[0],y+.11*sy+Math.sin(t*Math.PI)*.22+jump,z-origin[1]);
    if (t === 1 && !reacting && motion) {state.previous=from.key;state.from=state.to;state.to="";state.time=0;}
  });
  return <group ref={ref} scale={.55}>
    <group ref={facing}><CompanionBody pet={pet} jelly eyeRig={eyes} /></group>
    <CompanionHearts color={pet.color} elapsed={heartTime} motion={motion} depth={-.16} />
  </group>;
}
type MapCell={key:string;x:number;z:number;y:number;blocked:boolean;road?:boolean};
const cellKey=(x:number,z:number)=>`${Math.round(x*2)},${Math.round((z-.25)*2)}`;
function mapTerrain(records:ForestMemory[]) {
  const cells=new Map<string,MapCell>();
  const groups=new Map<string,MapCell[]>();
  for(const r of records) {
    const [cx,cz]=plotCenter(r);
    const group=groups.get(r.projectId)??[];
    for(const p of partsFor(r,true,true).filter(p=>p.intro?.ground)) {
      const x=cx+p.p[0],z=cz+p.p[2],key=cellKey(x,z);
      const cell={key,x,z,y:p.p[1]+p.s[1]/2,blocked:Math.abs(x-cx)<.26 && Math.abs(z-cz)<.51};
      cells.set(key,cell);group.push(cell);
    }
    groups.set(r.projectId,group);
  }
  const islands=[...groups.values()];
  for(let i=1;i<islands.length;i++) {
    let pair:[MapCell,MapCell]|undefined, distance=Infinity;
    for(const a of islands[i].filter(c=>!c.blocked)) for(const b of islands.slice(0,i).flat().filter(c=>!c.blocked)) {
      const d=Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
      if(d<distance){distance=d;pair=[a,b];}
    }
    if(!pair) continue;
    const [from,to]=pair;let x=from.x,z=from.z;
    for(let n=0;n<1000 && (Math.abs(x-to.x)>.01||Math.abs(z-to.z)>.01);n++) {
      if(Math.abs(x-to.x)>.01)x+=Math.sign(to.x-x)*.5;else z+=Math.sign(to.z-z)*.5;
      const key=cellKey(x,z);
      if(!cells.has(key)) cells.set(key,{key,x,z,y:.12,blocked:false,road:true});
    }
  }
  return cells;
}
function ForestRoads({records,origin,animation}:{records:ForestMemory[];origin:[number,number];animation:MutableRefObject<AnimationState>}) {
  const parts=useMemo(()=>[...mapTerrain(records).values()].filter(c=>c.road).map(c=>({
    id:c.key,shape:"tile" as Shape,color:"#B8DED5",p:[c.x-origin[0],c.y/2,c.z-origin[1]] as [number,number,number],
    s:[.492,c.y,.492] as [number,number,number],q:[0,0,0,1] as [number,number,number,number],
    tileKey:c.key,intro:{unit:c.key,pivot:[c.x-origin[0],0,c.z-origin[1]] as [number,number,number],ground:true}
  })),[records,origin]);
  return parts.length?<PartBatch shape="tile" parts={parts} animation={animation}/>:null;
}

export function PersonalForestScene({
  allRecords,
  embedded = false,
  pet,
  petPaused = false,
  petInteraction,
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
  allRecords?: ForestMemory[];
  embedded?: boolean;
  pet?: Companion;
  petPaused?: boolean;
  petInteraction?: MutableRefObject<ForestPetInteraction | null>;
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
    trail: new Map(),
    trailTint: new Color(),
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
  const signature = records.map((r) => `${r.id}:${r.impact}:${r.plot.x}:${r.plot.z}`).join("|");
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
        const shape = part.shape;
        const rendered = {
          ...part,
          tileKey: part.intro?.ground ? cellKey(cx+part.p[0],cz+part.p[2]) : undefined,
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
      <ForestRoads records={allRecords ?? records} origin={origin} animation={animation} />
      {pet && <ForestPet pet={pet} records={allRecords ?? records} origin={origin} animation={animation}
        motion={motion} paused={petPaused} interaction={petInteraction} />}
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
