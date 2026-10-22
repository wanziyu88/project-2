import { FloorCarpets } from "./FloorCarpets";
import {
  Ball,
  Block,
  Books,
  Cable,
  Plant,
  RepeatedBlocks,
  Rod,
  usePalette,
} from "./parts";
export function BaseDetails({
  stage,
  furniture,
}: {
  stage: number;
  furniture: number;
}) {
  const p = usePalette();
  if (stage < 0.3) return null;
  return (
    <group name="boxhouse-details">
      <FloorCarpets round={stage >= 0.6 && furniture >= 0.3} />
      {stage >= 0.6 && (
        <>
          <Plant at={[2.12, 0.24, 0.75]} scale={1.04} />
          <Plant at={[-0.72, 0.24, -1.35]} scale={0.8} />
          <Block
            at={[1.12, 0.375, 0.92]}
            size={[0.43, 0.27, 0.43]}
            color={p.pink}
          />
          <Block
            at={[1.12, 0.513, 0.92]}
            size={[0.39, 0.01, 0.39]}
            color="#d3a5b7"
            radius={0.005}
          />
          {furniture >= 0.6 && (
            <>
              <Books at={[-0.24, 0.744, -0.58]} />
              <Books at={[1.49, 0.55, -0.65]} upright />
              <Books at={[1.88, 0.3, -0.65]} />
              <mesh position={[0.5, 0.79, -0.36]} castShadow>
                <cylinderGeometry args={[0.055, 0.045, 0.1, 12]} />
                <meshStandardMaterial color={p.pink} />
              </mesh>
              <mesh
                position={[0.562, 0.8, -0.36]}
                rotation={[0, Math.PI / 2, 0]}
              >
                <torusGeometry args={[0.035, 0.009, 6, 12]} />
                <meshStandardMaterial color={p.pink} />
              </mesh>
              <Block
                at={[0.18, 0.748, -0.46]}
                size={[0.32, 0.007, 0.29]}
                color={p.paper}
                rotation={[0, -0.15, 0]}
                radius={0}
              />
            </>
          )}
        </>
      )}
      {stage === 1 && furniture >= 0.6 && (
        <group position={[0.57, 0.74, -0.79]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.025, 12]} />
            <meshStandardMaterial color={p.teal} />
          </mesh>
          <Rod
            a={[0, 0.02, 0]}
            b={[0, 0.08, 0]}
            radius={0.014}
            color={p.brass}
          />
          <mesh position={[0, 0.095, 0]}>
            <coneGeometry args={[0.09, 0.075, 16, 1, true]} />
            <meshStandardMaterial color={p.mint} side={2} />
          </mesh>
          <Ball at={[0, 0.073, 0]} radius={0.022} color="#fff2bb" glow />
        </group>
      )}
    </group>
  );
}
export function LidDetails({
  stage,
  furniture,
}: {
  stage: number;
  furniture: number;
}) {
  const p = usePalette();
  if (stage < 0.3) return null;
  return (
    <group name="boxhouse-lid-details" position={[0, 0, -0.4]}>
      {[
        [-1.94, 2.68],
        [1.91, 1.52],
      ].map(([x, z], i) => (
        <group key={x}>
          <Block at={[x, 0.13, z]} size={[0.65, 0.08, 0.7]} color={p.cream} />
          <Block
            at={[x, 0.08, z]}
            size={[0.53, 0.035, 0.58]}
            color={i ? p.pink : p.mint}
          />
          {stage === 1 && (
            <>
              <Ball
                at={[x - 0.1, 0.045, z + 0.11]}
                scale={[0.12, 0.012, 0.12]}
                color={p.paper}
              />
              <Block
                at={[x + 0.08, 0.043, z - 0.13]}
                size={[0.24, 0.02, 0.12]}
                color={p.teal}
                rotation={[0, 0.3, 0]}
              />
            </>
          )}
        </group>
      ))}
      {stage >= 0.6 && (
        <>
          <RepeatedBlocks
            items={Array.from({ length: 6 }, (_, i) => ({
              at: [-0.12, 0.058, 3.41 - i * 0.105],
              size: [2.43, 0.05, 0.08],
            }))}
            color={p.cream}
          />
          <Rod
            a={[-1.4, 0.04, 2.87]}
            b={[-1.4, 0.04, 3.59]}
            radius={0.008}
            color={p.wood}
          />
          {[0, 1, 2, 3].map((i) => (
            <Block
              key={i}
              at={[-0.85 + i * 0.5, 0.14, 0.72]}
              size={[0.29, 0.02, 0.24]}
              color={[p.pink, p.mint, p.cream, p.paper][i]}
              rotation={[0, (i - 1) * 0.08, 0]}
              radius={0.006}
            />
          ))}
          {furniture >= 0.6 && (
            <>
              {[0, 1, 2, 3, 4].map((i) => (
                <Block
                  key={i}
                  at={[1.57 + i * 0.15, 0.04, 2.94]}
                  size={[0.115, 0.17, 0.38 + (i % 2) * 0.06]}
                  color={[p.mint, p.pink, p.wood, p.cream, p.teal][i]}
                  radius={0.012}
                />
              ))}
              <Block
                at={[-1.93, -0.035, 1.22]}
                size={[0.34, 0.14, 0.27]}
                color={p.pink}
              />
              <Ball
                at={[-1.93, -0.04, 1.45]}
                scale={[0.23, 0.08, 0.16]}
                color={p.leaf}
              />
            </>
          )}
        </>
      )}
      {stage === 1 && (
        <>
          <Cable
            points={[
              [-2.25, 0.06, 3.88],
              [-1.3, 0.02, 3.53],
              [0, 0.02, 3.78],
              [1.3, 0.02, 3.48],
              [2.25, 0.06, 3.88],
            ]}
            color={p.wood}
          />
          {Array.from({ length: 10 }, (_, i) => {
            const x = -2.16 + i * 0.48,
              z = 3.68 + 0.12 * Math.cos(i * 1.5);
            return (
              <group key={i}>
                <Rod
                  a={[x, 0.02, z + 0.05]}
                  b={[x, -0.04, z - 0.02]}
                  radius={0.009}
                  color={p.brass}
                />
                <Ball
                  at={[x, -0.065, z - 0.055]}
                  radius={0.043}
                  color="#fff1c0"
                  glow
                />
              </group>
            );
          })}
        </>
      )}
    </group>
  );
}
