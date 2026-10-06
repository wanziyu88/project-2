import { Base, Ball, Block } from "./ModelParts";
function Palm({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.3, z]}>
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.17, 2, 10]} />
        <meshStandardMaterial color="#c3a180" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={i}
          position={[
            Math.cos((i * Math.PI) / 3) * 0.45,
            2,
            Math.sin((i * Math.PI) / 3) * 0.45,
          ]}
          rotation={[0, (-i * Math.PI) / 3, 0.25]}
          scale={[0.85, 0.08, 0.25]}
          castShadow
        >
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={i % 2 ? "#83cbb5" : "#a2ddc2"} />
        </mesh>
      ))}
    </group>
  );
}
export function PondScene({
  stage,
  colors,
}: {
  stage: number;
  colors: Record<string, string>;
}) {
  return (
    <group position={[0, -0.65, 0]}>
      <Base color="#dfcdb5" top="#f2e6cf" />
      {stage >= 1 && (
        <>
          <mesh
            position={[0, 0.32, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[1.8, 1.25, 1]}
            receiveShadow
          >
            <circleGeometry args={[1, 64]} />
            <meshStandardMaterial
              color="#78d8d2"
              roughness={0.24}
              metalness={0.12}
            />
          </mesh>
          {Array.from({ length: 18 }, (_, i) => (
            <Ball
              key={i}
              position={[
                Math.cos((i * Math.PI) / 9) * 1.95,
                0.38,
                Math.sin((i * Math.PI) / 9) * 1.35,
              ]}
              scale={[1.4, 0.65, 1]}
              radius={0.19}
              color={i % 3 === 0 ? colors.lin || "#91cfc7" : "#dddace"}
            />
          ))}
        </>
      )}
      {stage >= 2 &&
        [-2.45, 2.4].map((x, i) => (
          <mesh
            key={x}
            position={[x, 0.32, i ? 0.85 : -0.75]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[0.37, 28]} />
            <meshStandardMaterial color="#a6e5db" />
          </mesh>
        ))}
      {stage >= 3 &&
        [-1.25, -0.65, 1.15].map((x, i) => (
          <group key={x} position={[x, 0.34, -0.7 + i * 0.4]}>
            {[-0.16, 0, 0.16].map((a, j) => (
              <Block
                key={a}
                position={[a, 0.2 + j * 0.05, 0]}
                size={[0.06, 0.5 + j * 0.1, 0.045]}
                rotation={[0, 0, a * 2]}
                color="#64bfa0"
              />
            ))}
          </group>
        ))}
      {stage >= 4 && (
        <>
          <Palm x={-2.3} z={-1.45} />
          <Palm x={2.15} z={-1.4} />
        </>
      )}
      {stage >= 5 && (
        <>
          {[-0.7, 0.2, 0.95].map((x, i) => (
            <group
              key={x}
              position={[x, 0.37, 0.35 - i * 0.25]}
              rotation={[0, i, 0]}
            >
              <Ball
                position={[0, 0, 0]}
                scale={[1.9, 0.5, 1]}
                color={i % 2 ? "#f1accd" : "#f4c475"}
                radius={0.12}
              />
              <mesh position={[-0.26, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <coneGeometry args={[0.12, 0.2, 3]} />
                <meshStandardMaterial color="#ecac7b" />
              </mesh>
            </group>
          ))}
          <group position={[1.65, 0.4, 0.9]}>
            <Ball
              position={[0, 0, 0]}
              scale={[1.2, 0.55, 1]}
              color="#77b9a2"
              radius={0.22}
            />
            <Ball position={[0.28, 0, 0]} color="#98ceb4" radius={0.1} />
            {[-1, 1].flatMap((x) =>
              [-1, 1].map((z) => (
                <Ball
                  key={`${x}-${z}`}
                  position={[x * 0.15, -0.04, z * 0.2]}
                  color="#98ceb4"
                  radius={0.07}
                />
              )),
            )}
          </group>
          <group position={[-1.8, 0.45, 1.4]}>
            <Ball position={[0, 0, 0]} color="#e9ad9d" radius={0.13} />
            {[-1, 1].map((x) => (
              <Ball
                key={x}
                position={[x * 0.19, 0.04, 0]}
                color="#e9ad9d"
                radius={0.075}
              />
            ))}
          </group>
          <Ball
            position={[0.3, 0.36, -0.8]}
            scale={[2, 0.4, 0.5]}
            color="#ebb4b0"
            radius={0.1}
          />
        </>
      )}
      {stage >= 6 &&
        [-0.9, 0.6].map((x) => (
          <group key={x} position={[x, 0.38, -0.45]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.3, 24]} />
              <meshStandardMaterial color="#91cdae" />
            </mesh>
            <Ball position={[0, 0.08, 0]} color="#f0a2cb" radius={0.12} />
          </group>
        ))}
    </group>
  );
}
