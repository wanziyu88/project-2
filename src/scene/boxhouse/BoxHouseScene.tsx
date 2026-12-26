import { GirlResident } from "./GirlResident";
import { CaseStickers, useStickerAtlas } from "./CaseStickers";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { CaseBase, CaseLid } from "./CaseShell";
import { BaseFurniture, LidFurniture } from "./Furniture";
import { BaseDetails, LidDetails } from "./Details";
import { Block, PaletteContext, Rod } from "./parts";
import {
  PALETTE,
  SIZE,
  resolveProgress,
  rigPose,
  type BoxHouseProgress,
  type Palette,
  type TransitionState,
} from "./boxHouseConfig";

export interface BoxHouseSceneProps {
  progress: BoxHouseProgress;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  motionEnabled?: boolean;
  paused?: boolean;
  showStickerControls?: boolean;
  palette?: Partial<Palette>;
  onTransitionStateChange?: (state: TransitionState) => void;
}
function LadderSegment({ color }: { color: string }) {
  return (
    <>
      {[-0.23, 0.23].map((x) => (
        <Rod
          key={x}
          a={[x, 0, 0]}
          b={[x, 0, 0.75]}
          color={color}
          radius={0.025}
        />
      ))}
      {[0.12, 0.36, 0.6].map((z) => (
        <Rod
          key={z}
          a={[-0.23, 0, z]}
          b={[0.23, 0, z]}
          color={color}
          radius={0.022}
        />
      ))}
    </>
  );
}
export function BoxHouseScene({
  progress,
  open,
  onOpenChange,
  motionEnabled = true,
  paused = false,
  showStickerControls = false,
  palette,
  onTransitionStateChange,
}: BoxHouseSceneProps) {
  const resolved = resolveProgress(progress);
  const stickers = useStickerAtlas();
  const colors = useMemo(() => ({ ...PALETTE, ...palette }), [palette]);
  const lid = useRef<Group>(null),
    ladder = useRef<Group>(null),
    fold = useRef<Group>(null),
    latch = useRef<Group>(null);
  const wire = useRef<InstancedMesh>(null);
  const mounts = useRef<InstancedMesh>(null);
  const target = resolved.canToggle ? Number(open) : 1;
  const motion = useRef({
    value: target,
    start: target,
    target,
    elapsed: 0,
    busy: false,
  });
  const callback = useRef(onTransitionStateChange);
  callback.current = onTransitionStateChange;
  const { invalidate, gl } = useThree();
  const gesture = useRef({
    ids: new Set<number>(),
    x: 0,
    y: 0,
    cancelled: false,
  });
  useEffect(() => {
    const canvas = gl.domElement;
    const down = (e: PointerEvent) => {
      const g = gesture.current;
      if (g.ids.size === 0) {
        g.x = e.clientX;
        g.y = e.clientY;
        g.cancelled = e.button !== 0;
      }
      g.ids.add(e.pointerId);
      if (g.ids.size > 1) g.cancelled = true;
    };
    const move = (e: PointerEvent) => {
      const g = gesture.current;
      if (g.ids.size && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 6)
        g.cancelled = true;
    };
    const up = (e: PointerEvent) => gesture.current.ids.delete(e.pointerId);
    const cancel = () => {
      gesture.current.cancelled = true;
      gesture.current.ids.clear();
    };
    canvas.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      canvas.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, [gl]);
  const cableMath = useMemo(
    () => ({
      a: new Vector3(),
      b: new Vector3(),
      mid: new Vector3(),
      direction: new Vector3(),
      matrix: new Matrix4(),
      quaternion: new Quaternion(),
      scale: new Vector3(),
      up: new Vector3(0, 1, 0),
      curve: new CatmullRomCurve3([
        new Vector3(),
        new Vector3(),
        new Vector3(),
        new Vector3(),
      ]),
    }),
    [],
  );
  function applyPose() {
    const pose = rigPose(motion.current.value);
    if (lid.current) lid.current.rotation.x = -pose.angle;
    if (ladder.current) {
      ladder.current.rotation.x = pose.ladderRoot;
      ladder.current.position.set(-2.18, pose.ladderY, pose.ladderZ);
    }
    if (fold.current) fold.current.rotation.x = pose.ladderFold;
    if (latch.current) latch.current.rotation.x = pose.latch * -0.75;
    if (mounts.current) {
      const m = cableMath;
      [-2.41, -1.95].forEach((x, i) => {
        m.a.set(x, 1.1, SIZE.depth / 2 - 0.04);
        m.b.set(x, pose.ladderY, pose.ladderZ);
        m.direction.subVectors(m.b, m.a);
        const length = m.direction.length();
        m.quaternion.setFromUnitVectors(m.up, m.direction.normalize());
        m.mid.addVectors(m.a, m.b).multiplyScalar(0.5);
        m.scale.set(1, length, 1);
        m.matrix.compose(m.mid, m.quaternion, m.scale);
        mounts.current!.setMatrixAt(i, m.matrix);
      });
      mounts.current.instanceMatrix.needsUpdate = true;
      mounts.current.computeBoundingSphere();
    }
    if (wire.current) {
      const m = cableMath;
      m.curve.points[0].set(2.24, 0.98, -1.22);
      m.curve.points[3]
        .set(2.24, 0.06, 2.9)
        .applyAxisAngle(new Vector3(1, 0, 0), -pose.angle)
        .add(new Vector3(0, SIZE.hingeY, SIZE.hingeZ));
      m.curve.points[1].lerpVectors(m.curve.points[0], m.curve.points[3], 0.3);
      m.curve.points[2].lerpVectors(m.curve.points[0], m.curve.points[3], 0.72);
      m.curve.points[1].y -= 0.12 * Math.sin(pose.angle);
      m.curve.points[2].y -= 0.1 * Math.sin(pose.angle);
      for (let i = 0; i < 24; i++) {
        m.curve.getPoint(i / 24, m.a);
        m.curve.getPoint((i + 1) / 24, m.b);
        m.direction.subVectors(m.b, m.a);
        const length = m.direction.length();
        m.quaternion.setFromUnitVectors(m.up, m.direction.normalize());
        m.mid.addVectors(m.a, m.b).multiplyScalar(0.5);
        m.scale.set(1, length, 1);
        m.matrix.compose(m.mid, m.quaternion, m.scale);
        wire.current.setMatrixAt(i, m.matrix);
      }
      wire.current.instanceMatrix.needsUpdate = true;
      wire.current.computeBoundingSphere();
    }
  }
  useLayoutEffect(() => {
    const m = motion.current;
    if (m.target !== target) {
      m.start = m.value;
      m.target = target;
      m.elapsed = 0;
      m.busy = true;
    }
    if (!motionEnabled || !resolved.canToggle) {
      m.value = target;
      m.busy = false;
    }
    callback.current?.(
      m.busy ? (target ? "opening" : "closing") : target ? "opened" : "closed",
    );
    applyPose();
    invalidate();
  }, [
    target,
    motionEnabled,
    resolved.canToggle,
    progress.shell,
    progress.furniture,
    progress.details,
  ]);
  useEffect(() => {
    if (!paused) invalidate();
  }, [paused, invalidate]);
  useFrame((_, delta) => {
    const m = motion.current;
    if (paused) return;
    if (m.busy) {
      m.elapsed += Math.min(delta, 0.05);
      const t = Math.min(m.elapsed / 1.35, 1);
      m.value = m.start + (m.target - m.start) * t;
      if (t === 1) {
        m.busy = false;
        callback.current?.(m.target ? "opened" : "closed");
      }
      applyPose();
      invalidate();
    }
  });
  function toggle(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    if (
      !resolved.canToggle ||
      motion.current.busy ||
      gesture.current.cancelled ||
      event.delta > 6 ||
      event.button !== 0
    )
      return;
    onOpenChange(!open);
  }
  return (
    <PaletteContext.Provider value={colors}>
      <group name="boxhouse-scene" userData={{ sceneModule: "shell" }}>
        <CaseBase stage={resolved.shell} />
        {resolved.base && (
          <>
            <group userData={{ sceneModule: "furniture" }}>
              <BaseFurniture
                stage={resolved.furniture}
                details={resolved.details}
              />
            </group>
            <group userData={{ sceneModule: "details" }}>
              <CaseStickers
                part="base"
                key={`base-${open}-${motionEnabled}-${paused}`}
                motionEnabled={motionEnabled}
                ready={() => !motion.current.busy && !paused}
                stage={resolved.details}
                texture={stickers}
              />
              {resolved.details >= 0.6 && resolved.furniture >= 0.6 && (
                <GirlResident
                  animate={
                    resolved.details === 1 && motionEnabled && !paused && open
                  }
                  ready={() =>
                    !motion.current.busy && motion.current.value === 1
                  }
                />
              )}
              <BaseDetails
                stage={resolved.details}
                furniture={resolved.furniture}
              />
            </group>
          </>
        )}
        {resolved.base && (
          <group
            name="boxhouse-hinge"
            ref={lid}
            position={[0, SIZE.hingeY, SIZE.hingeZ]}
            onClick={toggle}
          >
            <CaseLid stage={resolved.shell} />
            {resolved.lid && (
              <>
                <group userData={{ sceneModule: "furniture" }}>
                  <LidFurniture stage={resolved.furniture} />
                </group>
                <group userData={{ sceneModule: "details" }}>
                  <CaseStickers
                    part="lid"
                    showPositionControls={showStickerControls}
                    key={`lid-${open}-${motionEnabled}-${paused}`}
                    motionEnabled={motionEnabled}
                    ready={() => !motion.current.busy && !paused}
                    stage={resolved.details}
                    texture={stickers}
                  />
                  <LidDetails
                    stage={resolved.details}
                    furniture={resolved.furniture}
                  />
                </group>
              </>
            )}
          </group>
        )}
        {resolved.lid && resolved.details === 1 && (
          <group userData={{ sceneModule: "details" }}>
            <instancedMesh
              ref={mounts}
              args={[undefined, undefined, 2]}
              castShadow
            >
              <cylinderGeometry args={[0.035, 0.035, 1, 8]} />
              <meshStandardMaterial color={colors.brass} />
            </instancedMesh>
            <group
              name="boxhouse-ladder"
              ref={ladder}
              position={[-2.18, 0.84, SIZE.depth / 2 - 0.2]}
            >
              <LadderSegment color={colors.wood} />
              {[-0.23, 0.23].map((x) => (
                <Rod
                  key={x}
                  a={[x, 0, 0.75]}
                  b={[x, 0.05, 0.75]}
                  color={colors.brass}
                  radius={0.03}
                />
              ))}
              <group ref={fold} position={[0, 0.05, 0.75]}>
                <LadderSegment color={colors.wood} />
              </group>
            </group>
            <instancedMesh
              name="boxhouse-retracting-cable"
              ref={wire}
              args={[undefined, undefined, 24]}
            >
              <cylinderGeometry args={[0.009, 0.009, 1, 5]} />
              <meshStandardMaterial color={colors.wood} />
            </instancedMesh>
          </group>
        )}
        {resolved.shell === 1 && (
          <group ref={latch} position={[0, 1.03, SIZE.depth / 2 + 0.03]}>
            {[-1.65, 1.65].map((x) => (
              <Block
                key={x}
                at={[x, -0.07, 0]}
                size={[0.15, 0.28, 0.065]}
                color={colors.brass}
                radius={0.025}
              />
            ))}
          </group>
        )}
      </group>
    </PaletteContext.Provider>
  );
}
