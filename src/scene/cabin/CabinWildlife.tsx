import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Vector3 } from "three";
import { Builder, type CabinTree } from "./cabinGeometry";
import { CabinMeshes } from "./CabinMeshes";
import { PERCH, birdPose, squirrelPose } from "./wildlifePaths";
import { bendTreePoint, type CabinDrag } from "./treeMotion";
import type { CabinPalette } from "./cabinState";

function buildAnimals(p: CabinPalette) {
  const squirrel = new Builder(),
    tail = new Builder(),
    leg = new Builder();
  squirrel.ball([0, 0.16, 0], [0.105, 0.135, 0.16], p.apricot, 1);
  squirrel.ball([0, 0.155, 0.095], [0.076, 0.11, 0.07], p.cream, 1);
  squirrel.ball([0, 0.275, 0.13], [0.098, 0.09, 0.09], p.apricot, 1);
  squirrel.ball([0, 0.247, 0.215], [0.06, 0.036, 0.046], p.cream, 1);
  squirrel.ball([0, 0.255, 0.25], [0.022, 0.017, 0.02], p.ink, 1);
  for (const side of [-1, 1]) {
    squirrel.ball(
      [side * 0.061, 0.355, 0.12],
      [0.033, 0.052, 0.024],
      p.apricot,
      1,
    );
    squirrel.ball(
      [side * 0.062, 0.358, 0.141],
      [0.019, 0.032, 0.007],
      p.pink,
      1,
    );
    squirrel.ball(
      [side * 0.082, 0.289, 0.175],
      [0.014, 0.017, 0.011],
      p.ink,
      1,
    );
    squirrel.ball([side * 0.087, 0.295, 0.182], [0.004, 0.005, 0.004], p.cream);
  }
  tail.ball([0, 0.08, -0.06], [0.08, 0.115, 0.08], p.apricot, 1);
  tail.ball([0, 0.21, -0.09], [0.115, 0.17, 0.09], p.apricot, 1);
  tail.ball([0, 0.34, -0.045], [0.105, 0.105, 0.08], p.gold, 1);
  tail.ball([0, 0.375, 0], [0.075, 0.065, 0.07], p.cream, 1);
  leg.ball([0, 0.045, 0], [0.033, 0.06, 0.04], p.apricot, 1);
  leg.ball([0, 0.012, 0.025], [0.035, 0.019, 0.06], p.woodDark);
  const bird = new Builder(),
    wing = new Builder();
  bird.ball([0, 0.15, 0], [0.105, 0.12, 0.15], p.roof, 1);
  bird.ball([0, 0.13, 0.075], [0.078, 0.08, 0.095], p.cream, 1);
  bird.ball([0, 0.255, 0.105], [0.085, 0.085, 0.087], p.roof, 1);
  bird.ball([0, 0.24, 0.198], [0.033, 0.024, 0.065], p.gold);
  bird.ball([0, 0.115, -0.18], [0.072, 0.035, 0.105], p.roofDark);
  for (const side of [-1, 1]) {
    bird.ball([side * 0.071, 0.269, 0.151], [0.014, 0.016, 0.009], p.ink, 1);
    bird.ball([side * 0.075, 0.274, 0.155], [0.004, 0.005, 0.004], p.cream);
    bird.beam(
      [side * 0.038, 0.07, 0.012],
      [side * 0.038, 0.01, 0.035],
      0.009,
      p.woodDark,
    );
    bird.beam(
      [side * 0.038, 0.01, 0.022],
      [side * 0.038, 0.01, 0.082],
      0.009,
      p.woodDark,
    );
  }
  wing.ball([0.085, -0.015, -0.01], [0.14, 0.025, 0.1], p.roofDark, 1);
  wing.ball([0.16, -0.015, -0.04], [0.065, 0.022, 0.085], p.mint, 1);
  return {
    squirrel: squirrel.finish(),
    tail: tail.finish(),
    leg: leg.finish(),
    bird: bird.finish(),
    wing: wing.finish(),
  };
}

export function CabinWildlife({
  colors,
  animate,
  paused,
  tree,
  lean,
}: {
  colors: CabinPalette;
  animate: boolean;
  paused: boolean;
  tree: CabinTree;
  lean: MutableRefObject<CabinDrag>;
}) {
  const model = useMemo(() => buildAnimals(colors), [colors]);
  const squirrel = useRef<Group>(null),
    tail = useRef<Group>(null),
    bird = useRef<Group>(null);
  const legs = useRef<(Group | null)[]>([]),
    wings = useRef<(Group | null)[]>([]);
  const time = useRef(0),
    anchor = useMemo(() => new Vector3(), []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    return () =>
      Object.values(model)
        .flat()
        .forEach((p) => p.geometry.dispose());
  }, [model, invalidate]);
  useEffect(() => {
    if (!animate) time.current = 0;
    invalidate();
  }, [animate, invalidate]);
  useFrame((_, dt) => {
    if (paused) return;
    if (animate) time.current += Math.min(dt, 0.04);
    const s = squirrelPose(time.current, animate),
      b = birdPose(time.current, animate);
    if (squirrel.current) {
      squirrel.current.position.copy(s.position);
      squirrel.current.rotation.set(-s.sniff * 0.06, s.yaw, 0);
      legs.current.forEach((leg, i) => {
        if (leg) leg.rotation.x = s.gait * s.speed * (i % 2 ? 1 : -1) * 0.4;
      });
      if (tail.current)
        tail.current.rotation.set(
          s.gait * s.speed * 0.07,
          s.gait * s.speed * 0.08,
          0,
        );
    }
    if (bird.current) {
      bendTreePoint(PERCH, tree, lean.current, anchor).sub(PERCH);
      bird.current.position
        .copy(b.position)
        .addScaledVector(anchor, b.anchorWeight);
      bird.current.rotation.set(b.pitch, b.yaw, 0);
      wings.current.forEach((wing) => {
        if (wing) wing.rotation.z = -(1.05 * (1 - b.flight) + b.wing);
      });
    }
    if (animate) invalidate();
  }, 0);
  return (
    <group name="forest-wildlife">
      <group ref={squirrel} position={[-1.25, 0.05, 1.27]}>
        <CabinMeshes parts={model.squirrel} />
        <group ref={tail} position={[0, 0.07, -0.135]}>
          <CabinMeshes parts={model.tail} />
        </group>
        {[-1, 1].flatMap((side, j) =>
          [-1, 1].map((end, k) => (
            <group
              key={`${side}:${end}`}
              position={[side * 0.076, 0.025, end * 0.08]}
              ref={(el) => {
                legs.current[j * 2 + k] = el;
              }}
            >
              <CabinMeshes parts={model.leg} />
            </group>
          )),
        )}
      </group>
      <group ref={bird} position={PERCH} rotation={[0, -Math.PI / 2, 0]}>
        <CabinMeshes parts={model.bird} />
        {[-1, 1].map((side, i) => (
          <group
            key={side}
            position={[side * 0.073, 0.19, 0]}
            scale={[side, 1, 1]}
            ref={(el) => {
              wings.current[i] = el;
            }}
          >
            <CabinMeshes parts={model.wing} />
          </group>
        ))}
      </group>
    </group>
  );
}
