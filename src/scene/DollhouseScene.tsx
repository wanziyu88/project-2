import { Base, Block, Ball } from "./ModelParts";
export function DollhouseScene({
  stage,
  colors,
}: {
  stage: number;
  colors: Record<string, string>;
}) {
  const pink = colors.lin || "#efa3cb";
  return (
    <group position={[0, -0.65, 0]}>
      <Base color="#c0dcd7" top="#f4eee9" />
      {stage >= 1 &&
        [-2.3, -1.9, -1.5].map((x, i) => (
          <Block
            key={x}
            position={[x, 0.48, 1.4]}
            size={[0.32, 0.32, 0.32]}
            color={[pink, "#9fe2db", "#f4d28e"][i]}
            rotation={[0, i * 0.4, 0]}
          />
        ))}
      {stage >= 2 && (
        <>
          <Block
            position={[0, 0.42, 0]}
            size={[3.2, 0.22, 2.2]}
            color="#cba989"
          />
          <Block
            position={[2.25, 0.45, -0.4]}
            size={[0.6, 0.26, 1.1]}
            color={pink}
          />
        </>
      )}
      {stage >= 3 && (
        <>
          <Block
            position={[0, 1.68, -1]}
            size={[3.2, 2.3, 0.12]}
            color={pink}
          />
          {[-1.55, 1.55].map((x) => (
            <Block
              key={x}
              position={[x, 1.68, 0]}
              size={[0.14, 2.3, 2]}
              color="#f9f3ed"
            />
          ))}
          <Block
            position={[0, 1.64, 0]}
            size={[3.2, 0.13, 2]}
            color="#b5ded5"
          />
          <Block
            position={[0.25, 2.22, -0.2]}
            size={[0.1, 1.1, 1.6]}
            color="#fff6ee"
          />
          {[-1, 1].map((s) => (
            <Block
              key={s}
              position={[s * 0.82, 3.16, 0]}
              size={[1.9, 0.12, 2.35]}
              rotation={[0, 0, -s * 0.48]}
              color="#82c6b8"
            />
          ))}
        </>
      )}
      {stage >= 4 && (
        <>
          <Block
            position={[-0.82, 0.71, -0.3]}
            size={[0.95, 0.32, 0.55]}
            color="#9fe2db"
          />
          <Block
            position={[-0.82, 0.98, -0.58]}
            size={[0.95, 0.35, 0.13]}
            color="#7abdaf"
          />
          <Block
            position={[0.8, 0.76, 0.28]}
            size={[0.65, 0.1, 0.58]}
            color="#e1bb8c"
          />
          <Block
            position={[0.8, 0.6, 0.28]}
            size={[0.1, 0.3, 0.1]}
            color="#e1bb8c"
          />
          <Block
            position={[-0.72, 1.95, -0.15]}
            size={[0.85, 0.25, 1.1]}
            color="#f5c2dd"
          />
          <Block
            position={[-0.72, 2.12, -0.52]}
            size={[0.7, 0.1, 0.25]}
            color="white"
          />
          {[0.65, 1.15].map((x) => (
            <Block
              key={x}
              position={[x, 2.3, -0.9]}
              size={[0.34, 0.48, 0.08]}
              color="#bceae4"
            />
          ))}
        </>
      )}
      {stage >= 5 &&
        [-0.45, 0.4].map((x, i) => (
          <group key={x} position={[x, 0.54, 1.15]}>
            <Ball position={[0, 0.38, 0]} color="#f5d4b5" radius={0.13} />
            <mesh position={[0, 0.15, 0]} castShadow>
              <coneGeometry args={[0.16, 0.3, 16]} />
              <meshStandardMaterial color={i ? pink : "#62c8bc"} />
            </mesh>
          </group>
        ))}
      {stage >= 6 &&
        [-2.35, 2.35].map((x) => (
          <group key={x}>
            <Block
              position={[x, 0.48, -1.4]}
              size={[0.48, 0.35, 0.48]}
              color="#edd5be"
            />
            <Ball position={[x, 0.88, -1.4]} color="#87c9b0" radius={0.4} />
            <Ball position={[x, 0.98, -1.15]} color={pink} radius={0.1} />
          </group>
        ))}
    </group>
  );
}
