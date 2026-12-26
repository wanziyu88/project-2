import { BASE_VOLUMES, LID_VOLUMES } from "./boxHouseConfig";
import { Ball, Block, Rod, usePalette } from "./parts";
export function BaseFurniture({
  stage,
  details,
}: {
  stage: number;
  details: number;
}) {
  const p = usePalette();
  if (stage < 0.3) return null;
  const floor = details >= 0.3 ? 0.24 : 0.2;
  const round = details >= 0.6;
  const lift = round ? 0.04 : details >= 0.3 ? 0.01 : 0;
  const feetAt = (x: number, z: number) =>
    (round &&
    Math.hypot(
      Math.max(0, Math.abs(x - 0.08) - 0.06),
      Math.max(0, Math.abs(z - 0.1) - 0.06),
    ) < 0.8
      ? 0.267
      : floor) - lift;
  const bed = BASE_VOLUMES[0].center,
    desk = BASE_VOLUMES[1].center,
    stool = BASE_VOLUMES[2].center,
    cabinet = BASE_VOLUMES[3].center;
  return (
    <group name="boxhouse-furniture">
      <group position={[bed[0], lift, bed[2]]}>
        <Block at={[0, 0.32, 0]} size={[1.42, 0.17, 2.08]} color={p.mint} />
        {[-0.57, 0.57].flatMap((x) =>
          [-0.87, 0.87].map((z) => (
            <Block
              key={`${x},${z}`}
              at={[x, (feetAt(x, z) + 0.32) / 2, z]}
              size={[0.12, 0.32 - feetAt(x, z), 0.12]}
              color={p.wood}
            />
          )),
        )}
        <Block at={[0, 0.54, -0.98]} size={[1.42, 0.51, 0.12]} color={p.teal} />
        {stage >= 0.6 && (
          <Block
            at={[0, 0.48, 0]}
            size={[1.32, 0.22, 1.94]}
            color={p.cream}
            radius={0.1}
          />
        )}
        {stage === 1 && (
          <>
            <Block
              at={[0, 0.602, 0.32]}
              size={[1.33, 0.12, 1.27]}
              color={p.pink}
              radius={0.055}
            />
            <Block
              at={[0, 0.675, -0.19]}
              size={[1.32, 0.03, 0.16]}
              color="#fbe3ec"
              radius={0.01}
            />
            {[-0.34, 0.34].map((x) => (
              <Block
                key={x}
                at={[x, 0.65, -0.65]}
                size={[0.57, 0.19, 0.4]}
                color={p.paper}
                radius={0.09}
                rotation={[0, x * 0.14, 0]}
              />
            ))}
          </>
        )}
      </group>
      <group position={[desk[0], 0, desk[2]]}>
        {[-0.58, 0.58].flatMap((x) =>
          [-0.28, 0.28].map((z) => (
            <Rod
              key={`${x},${z}`}
              a={[x, floor, z]}
              b={[x * 0.95, 0.67, z * 0.95]}
              radius={0.042}
              color={p.wood}
            />
          )),
        )}
        <Block at={[0, 0.57, 0]} size={[1.35, 0.08, 0.66]} color={p.lightWood} />
        {stage >= 0.6 && (
          <Block
            at={[0, 0.69, 0]}
            size={[1.42, 0.1, 0.78]}
            color={p.cream}
            radius={0.045}
          />
        )}
        {stage === 1 && (
          <>
            <Block
              at={[0.33, 0.59, 0.33]}
              size={[0.52, 0.12, 0.12]}
              color={p.mint}
            />
            <Ball at={[0.33, 0.59, 0.405]} radius={0.025} color={p.brass} />
          </>
        )}
      </group>
      <group position={[cabinet[0], 0, cabinet[2]]}>
        <Block
          at={[0, (floor + 0.28) / 2, 0]}
          size={[1.16, 0.28 - floor, 1.02]}
          color={p.mint}
        />
        {[-0.54, 0.54].map((x) => (
          <Block
            key={x}
            at={[x, stage >= 0.6 ? 0.5 : 0.53, 0]}
            size={[0.08, stage >= 0.6 ? 0.53 : 0.59, 1.02]}
            color={p.mint}
          />
        ))}
        <Block
          at={[0, stage >= 0.6 ? 0.5 : 0.53, -0.466]}
          size={[1, stage >= 0.6 ? 0.53 : 0.59, 0.08]}
          color={p.teal}
        />
        {stage >= 0.6 && (
          <>
            {[0.48, 0.8].map((y) => (
              <Block
                key={y}
                at={[0, y, 0]}
                size={y === 0.8 ? [1.16, 0.07, 1.02] : [1, 0.07, 0.928]}
                color={p.mint}
              />
            ))}
            <Block at={[0, 0.51, 0]} size={[0.06, 0.52, 0.94]} color={p.mint} />
          </>
        )}
        {stage === 1 && (
          <>
            <Block
              at={[0.28, 0.34, 0.49]}
              size={[0.47, 0.19, 0.06]}
              color={p.cream}
            />
            <Ball at={[0.28, 0.34, 0.53]} radius={0.022} color={p.brass} />
          </>
        )}
      </group>
      {stage >= 0.6 && (
        <group position={[stool[0], 0, stool[2]]}>
          {[-1, 1].flatMap((x) =>
            [-1, 1].map((z) => (
              <Rod
                key={`${x},${z}`}
                a={[x * 0.18, floor, z * 0.18]}
                b={[x * 0.13, 0.43, z * 0.13]}
                color={p.wood}
                radius={0.035}
              />
            )),
          )}
          <mesh position={[0, 0.44, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.26, 0.09, 20]} />
            <meshStandardMaterial color={p.lightWood} />
          </mesh>
          {stage >= 0.6 && (
            <Ball at={[0, 0.5, 0]} scale={[0.27, 0.06, 0.27]} color={p.pink} />
          )}
        </group>
      )}
    </group>
  );
}
export function LidFurniture({ stage }: { stage: number }) {
  const p = usePalette();
  if (stage < 0.6) return null;
  return (
    <group name="boxhouse-lid-furniture">
      {LID_VOLUMES.slice(0, 2).map((v) => (
        <Block
          key={v.name}
          name={v.name}
          at={v.center}
          size={v.size}
          color={p.cream}
        />
      ))}
    </group>
  );
}
