import { RoundedBox } from "@react-three/drei";
import { Base, Block, Ball, type Vec3 } from "./ModelParts";

function Building({
  position,
  size,
  color,
  details,
  tower = false,
}: {
  position: Vec3;
  size: Vec3;
  color: string;
  details: boolean;
  tower?: boolean;
}) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <RoundedBox
        args={size}
        radius={0.045}
        smoothness={3}
        position={[0, h / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={color} roughness={0.8} />
      </RoundedBox>
      <Block
        position={[0, h + 0.04, 0]}
        size={[w + 0.06, 0.08, d + 0.06]}
        color="#f3ebdd"
      />
      <Block
        position={[0, h + 0.12, 0]}
        size={[w * 0.48, 0.16, d * 0.5]}
        color="#81bcb5"
      />
      {tower && (
        <Block
          position={[0, h + 0.36, 0]}
          size={[0.035, 0.35, 0.035]}
          color="#d6bb85"
        />
      )}
      {details &&
        Array.from({ length: Math.max(1, Math.floor(h / 0.32)) }, (_, i) => (
          <group key={i}>
            {[-0.23, 0.23].map((x) => (
              <Block
                key={x}
                position={[x * w, 0.2 + i * 0.3, d / 2 + 0.008]}
                size={[w * 0.23, 0.1, 0.02]}
                color="#eafefc"
              />
            ))}
            <Block
              position={[w / 2 + 0.008, 0.2 + i * 0.3, 0]}
              size={[0.02, 0.1, d * 0.58]}
              color="#d9f0ed"
            />
          </group>
        ))}
      {!tower && (
        <Block
          position={[0, 0.18, d / 2 + 0.015]}
          size={[0.17, 0.36, 0.03]}
          color="#739d99"
        />
      )}
    </group>
  );
}
function Tree({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.31, z]}>
      <Block
        position={[0, 0.18, 0]}
        size={[0.055, 0.36, 0.055]}
        color="#c3ac8e"
      />
      <Ball
        position={[0, 0.48, 0]}
        radius={0.25}
        scale={[0.85, 1.15, 0.85]}
        color="#a6d4c5"
      />
    </group>
  );
}
export function CityScene({ stage }: { stage: number }) {
  const detail = stage >= 6;
  return (
    <group position={[0, -0.65, 0]}>
      <Base color="#bddbd5" top="#f3eee4" />
      {/* Plots remain visible even before the first completed task. */}
      {[
        [-2, -1.15],
        [-0.8, -1.15],
        [0.6, -1.15],
        [-2, 0.15],
        [-0.85, 0.15],
        [1.85, -0.7],
      ].map(([x, z]) => (
        <Block
          key={`${x},${z}`}
          position={[x, 0.315, z]}
          size={[0.96, 0.025, 0.84]}
          color="#d7e4da"
        />
      ))}
      {stage >= 1 && (
        <>
          <Block
            position={[0, 0.325, 0.9]}
            size={[5.7, 0.04, 0.38]}
            color="#bbd8d4"
          />
          <Block
            position={[0.15, 0.327, -0.5]}
            size={[0.34, 0.04, 2.5]}
            color="#bbd8d4"
          />
          <Block
            position={[2.25, 0.327, 0.1]}
            size={[0.3, 0.04, 2.7]}
            color="#bbd8d4"
          />
          {[-2.5, -1.6, -0.7, 0.2, 1.1, 2].map((x) => (
            <Block
              key={x}
              position={[x, 0.351, 0.9]}
              size={[0.23, 0.009, 0.025]}
              color="#fffaf0"
            />
          ))}
        </>
      )}
      {stage >= 2 &&
        stage < 3 &&
        [-2, -0.85].map((x) => (
          <group key={x} position={[x, 0.34, 0.15]}>
            <Block
              position={[0, 0.05, 0]}
              size={[0.94, 0.1, 0.8]}
              color="#d8c7ac"
            />
            {[-0.37, 0.37].flatMap((dx) =>
              [-0.3, 0.3].map((z) => (
                <Block
                  key={`${dx},${z}`}
                  position={[dx, 0.4, z]}
                  size={[0.07, 0.7, 0.07]}
                  color="#a7c7bc"
                />
              )),
            )}
            <Block
              position={[0, 0.72, 0]}
              size={[0.86, 0.08, 0.7]}
              color="#d4dfd1"
            />
          </group>
        ))}
      {stage >= 3 && (
        <>
          <Building
            position={[-2, 0.34, 0.15]}
            size={[0.92, 0.65, 0.8]}
            color="#efbdd5"
            details={detail}
          />
          <Building
            position={[-0.85, 0.34, 0.15]}
            size={[0.8, 0.88, 0.75]}
            color="#a6dcd4"
            details={detail}
          />
          <Block
            position={[-1.65, 0.34, 1.55]}
            size={[1.65, 0.045, 0.65]}
            color="#e5d9c6"
          />
        </>
      )}
      {stage >= 4 && (
        <>
          <Building
            position={[1.4, 0.34, -0.85]}
            size={[0.88, 1.42, 1]}
            color="#c0d7d5"
            details={detail}
          />
          <Building
            position={[1.35, 0.34, 0.28]}
            size={[0.65, 0.64, 0.65]}
            color="#f0d8c3"
            details={detail}
          />
          <Block
            position={[0.25, 1.1, -0.15]}
            size={[2.7, 0.08, 0.2]}
            color="#d6bbad"
          />
          {[-0.7, 0.55].map((x) => (
            <Block
              key={x}
              position={[x, 0.71, -0.15]}
              size={[0.055, 0.74, 0.055]}
              color="#c5b89f"
            />
          ))}
          <mesh position={[1.7, 0.355, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.55, 40]} />
            <meshStandardMaterial color="#d2e9e3" roughness={0.8} />
          </mesh>
        </>
      )}
      {stage >= 5 && (
        <>
          <Building
            position={[-2, 0.34, -1.15]}
            size={[0.78, 2.05, 0.8]}
            color="#9fe2db"
            details={detail}
            tower
          />
          <Building
            position={[-0.8, 0.34, -1.15]}
            size={[0.77, 2.95, 0.85]}
            color="#d8e5d6"
            details={detail}
            tower
          />
          <Building
            position={[0.6, 0.34, -1.3]}
            size={[0.7, 2.4, 0.72]}
            color="#e7b7d2"
            details={detail}
            tower
          />
        </>
      )}
      {stage >= 6 && (
        <>
          {[
            [-2.6, 1.45],
            [-0.8, 1.7],
            [2.65, -1.5],
            [2.7, 0.45],
            [-2.7, -0.6],
          ].map(([x, z]) => (
            <Tree key={`${x},${z}`} x={x} z={z} />
          ))}
          <mesh position={[1.7, 0.365, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.49, 0.56, 40]} />
            <meshStandardMaterial color="#fff5e2" />
          </mesh>
          <Ball
            position={[1.7, 0.44, 1.55]}
            radius={0.16}
            scale={[1, 0.5, 1]}
            color="#a0d8d3"
          />
          <Block
            position={[-1.9, 0.5, 1.6]}
            size={[0.52, 0.08, 0.18]}
            color="#d4b696"
          />
          {[-2.08, -1.72].map((x) => (
            <Block
              key={x}
              position={[x, 0.42, 1.6]}
              size={[0.045, 0.15, 0.15]}
              color="#98b2aa"
            />
          ))}
        </>
      )}
      {stage >= 1 &&
        stage < 7 &&
        [0, 1, 2].map((i) => (
          <Block
            key={i}
            position={[-2.4 + i * 0.26, 0.41, 1.85]}
            size={[0.2, 0.17, 0.16]}
            color={i === 1 ? "#ecc4d7" : "#d4c4a5"}
          />
        ))}
      {stage >= 7 && (
        <>
          {[-2.6, 0.65, 2.7].map((x) => (
            <group key={x} position={[x, 0.34, 0.75]}>
              <Block
                position={[0, 0.3, 0]}
                size={[0.035, 0.6, 0.035]}
                color="#8fafaa"
              />
              <Ball position={[0, 0.62, 0]} radius={0.085} color="#fff4db" />
            </group>
          ))}
          <Block
            position={[0.25, 0.36, 1.8]}
            size={[0.55, 0.055, 0.24]}
            color="#efc5dc"
          />
        </>
      )}
    </group>
  );
}
