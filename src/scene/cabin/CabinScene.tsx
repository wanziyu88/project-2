import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, DynamicDrawUsage, Mesh, Vector3 } from "three";
import { buildCabin } from "./cabinGeometry";
import { CabinMeshes as Batches } from "./CabinMeshes";
import { CabinWildlife } from "./CabinWildlife";
import {
  MAIN_LEAN,
  TREE_LEAN,
  bendTreePoint,
  stepTreeSpring,
  type CabinDrag,
  type Spring,
} from "./treeMotion";
import {
  CABIN_PALETTE,
  cabinNode,
  type CabinPalette,
  type CabinProgress,
} from "./cabinState";
import { groundHeight } from "./cabinLayout";

export type CabinSceneProps = {
  progress: CabinProgress;
  buildInLayers?: boolean;
  motionEnabled?: boolean;
  paused?: boolean;
  palette?: Partial<CabinPalette>;
  drag?: CabinDrag;
};

function FallingLeaves({ active, color }: { active: boolean; color: string }) {
  const leaves = useRef<(Mesh | null)[]>([]);
  const time = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [active, invalidate]);
  useFrame((_, dt) => {
    if (!active) return;
    time.current += Math.min(dt, 0.04);
    leaves.current.forEach((leaf, i) => {
      if (!leaf) return;
      // Outside the cabin, main canopy and stairs; separate left/right lanes.
      const side = i % 2 ? -1 : 1;
      const x = side * (2.68 + 0.07 * Math.sin(time.current * 0.7 + i));
      const z = -1.22 + (i % 4) * 0.36;
      const phase = (time.current * 0.105 + i * 0.137) % 1;
      leaf.position.set(
        x,
        groundHeight(x, z) + 0.05 + (1 - phase) * 2.3,
        z + Math.sin(time.current * 0.45 + i) * 0.035,
      );
      leaf.rotation.set(
        Math.sin(time.current + i) * 0.5,
        time.current * 0.4 + i,
        0.3,
      );
      const fade = Math.max(0, Math.min(1, phase * 10, (1 - phase) * 12));
      leaf.scale.set(0.08 * fade, 0.012 * fade, 0.045 * fade);
    });
    invalidate();
  });
  return (
    <group visible={active}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh
          key={i}
          scale={[0.08, 0.012, 0.045]}
          position={[2.68, 2, -0.5]}
          ref={(el) => {
            leaves.current[i] = el;
          }}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/** Pure 3D component: the host owns the canvas, camera, lighting and task data. */
export function CabinScene({
  progress,
  buildInLayers = false,
  motionEnabled = true,
  paused = false,
  palette,
  drag,
}: CabinSceneProps) {
  const colors = useMemo(() => ({ ...CABIN_PALETTE, ...palette }), [palette]);
  const forest = cabinNode(progress.forest),
    stairs = cabinNode(progress.stairs),
    house = cabinNode(progress.house),
    details = cabinNode(progress.details);
  const model = useMemo(
    () => buildCabin({ forest, stairs, house, details }, colors, buildInLayers),
    [forest, stairs, house, details, colors, buildInLayers],
  );
  const spring = useRef<Spring>({ x: 0, z: 0, vx: 0, vz: 0 });
  const mainLean = useRef<CabinDrag>({ x: 0, z: 0 });
  const point = useMemo(() => new Vector3(), []),
    bent = useMemo(() => new Vector3(), []);
  const deformable = useMemo(
    () =>
      model.trees.map((tree, i) => ({
        tree,
        lastX: NaN,
        lastZ: NaN,
        lean: { x: 0, z: 0 },
        factor: tree.main ? MAIN_LEAN / TREE_LEAN : 0.72 + (i % 4) * 0.07,
        parts: tree.parts.map((part) => {
          const pos = part.geometry.getAttribute("position") as BufferAttribute,
            normal = part.geometry.getAttribute("normal") as BufferAttribute;
          pos.setUsage(DynamicDrawUsage);
          normal.setUsage(DynamicDrawUsage);
          if (part.geometry.boundingSphere)
            part.geometry.boundingSphere.radius += 0.5;
          return {
            pos,
            normal,
            base: new Float32Array(pos.array),
            baseNormal: new Float32Array(normal.array),
          };
        }),
      })),
    [model],
  );
  const elapsed = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  const active = motionEnabled && !paused;
  useEffect(() => {
    invalidate();
    return () => {
      [
        ...model.body,
        ...model.trees.flatMap((t) => t.parts),
        ...model.terrain,
      ].forEach((part) => part.geometry.dispose());
    };
  }, [model, invalidate]);
  useEffect(() => {
    if (!motionEnabled) {
      spring.current = { x: 0, z: 0, vx: 0, vz: 0 };
      elapsed.current = 0;
    }
    invalidate();
  }, [motionEnabled, paused, invalidate]);
  useFrame((_, dt) => {
    if (paused) return;
    if (active) elapsed.current += Math.min(dt, 0.04);
    const target = active && drag ? drag : { x: 0, z: 0 };
    stepTreeSpring(spring.current, target, dt);
    for (const item of deformable) {
      const { tree, lean, factor } = item;
      const wind =
        active && model.state.canopyMotion
          ? Math.sin(elapsed.current * 0.8 + factor * 5) * 0.003
          : 0;
      lean.x = active ? (spring.current.x + wind) * factor : 0;
      lean.z = active ? (spring.current.z + wind * 0.6) * factor : 0;
      const limit = tree.main ? MAIN_LEAN : TREE_LEAN,
        length = Math.hypot(lean.x, lean.z);
      if (length > limit) {
        lean.x *= limit / length;
        lean.z *= limit / length;
      }
      if (tree.main) {
        mainLean.current.x = lean.x;
        mainLean.current.z = lean.z;
      }
      if (item.lastX === lean.x && item.lastZ === lean.z) continue;
      item.lastX = lean.x;
      item.lastZ = lean.z;
      for (const part of item.parts) {
        for (let j = 0; j < part.pos.count; j++) {
          const k = j * 3;
          point.set(part.base[k], part.base[k + 1], part.base[k + 2]);
          bendTreePoint(point, tree, lean, bent);
          part.pos.setXYZ(j, bent.x, bent.y, bent.z);
          const h = Math.max(0, point.y - tree.origin[1]);
          const nx = part.baseNormal[k],
            nz = part.baseNormal[k + 2];
          const ny =
            (part.baseNormal[k + 1] -
              ((2 * h) / tree.height) * (lean.x * nx + lean.z * nz)) /
            (1 - (lean.x ** 2 + lean.z ** 2) * 0.5);
          const norm = Math.hypot(nx, ny, nz) || 1;
          part.normal.setXYZ(j, nx / norm, ny / norm, nz / norm);
        }
        part.pos.needsUpdate = true;
        part.normal.needsUpdate = true;
      }
    }
    if (
      active &&
      (model.state.canopyMotion ||
        spring.current.x ||
        spring.current.z ||
        target.x ||
        target.z)
    )
      invalidate();
  }, -1);
  return (
    <group name="cabin-scene">
      {Object.entries(model.modules).map(([id, parts]) => (
        <group key={id} userData={{ sceneModule: id }}>
          <Batches parts={parts} />
        </group>
      ))}
      <group userData={{ sceneModule: "forest" }}>
        <Batches parts={model.terrain} vertexColors />
        {model.trees.map((tree, i) => (
          <Batches key={i} parts={tree.parts} />
        ))}
      </group>
      <group userData={{ sceneModule: "details" }}>
        {model.state.wildlifeVisible && model.trees[0] && (
          <CabinWildlife
            colors={colors}
            animate={motionEnabled && model.state.wildlifeMotion}
            paused={paused}
            tree={model.trees[0]}
            lean={mainLean}
          />
        )}
        {model.state.fallingLeaves && (
          <FallingLeaves active={active} color={colors.apricot} />
        )}
      </group>
    </group>
  );
}
