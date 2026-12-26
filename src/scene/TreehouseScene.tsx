import { RoundedBox } from "@react-three/drei";
import type { Member, Task } from "@/types";
import { Companion3D } from "./Companion3D";
function Box({
  position,
  size,
  color,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}
function Tree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.12, 0.23, 2.3, 7]} />
        <meshStandardMaterial color="#94745b" />
      </mesh>
      {[
        [0, 2.65, 0, 0.83],
        [-0.55, 2.28, 0.1, 0.65],
        [0.51, 2.44, 0, 0.67],
        [0.15, 2.18, 0.5, 0.68],
      ].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[s, 1]} />
          <meshStandardMaterial
            color={["#78b9a5", "#9cd4b9", "#b5dec6", "#7fbea8"][i]}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}
export function TreehouseScene({
  stage,
  colors,
  members,
  tasks,
}: {
  stage: number;
  colors: Record<string, string>;
  members: Member[];
  tasks: Task[];
}) {
  const wood = "#c89761",
    light = "#dcb57e";
  return (
    <group position={[0, -0.65, 0]}>
      <RoundedBox
        args={[6.4, 0.38, 4.65]}
        radius={0.17}
        smoothness={4}
        position={[0, 0, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#92c6b5" />
      </RoundedBox>
      <RoundedBox
        args={[6.2, 0.17, 4.45]}
        radius={0.08}
        smoothness={4}
        position={[0, 0.23, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#c5e5cf" />
      </RoundedBox>
      <Tree position={[-1.5, 0.3, -0.8]} scale={1.24} />
      <Tree position={[2.1, 0.3, -1.2]} scale={0.83} />
      <Tree position={[-2.5, 0.3, 0.75]} scale={0.7} />
      {[
        [-2.4, -1.5],
        [-1.8, 1.5],
        [2.4, 1.3],
        [2.6, -0.2],
        [-0.6, -1.8],
      ].map(([x, z], i) => (
        <mesh
          key={i}
          position={[x, 0.42, z]}
          castShadow
          scale={[0.4, 0.25, 0.3]}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 ? "#9bcbb8" : "#dfdcd0"} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[0.3 + i * 0.06, 0.34, 1.05 + i * 0.23]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <circleGeometry args={[0.2, 7]} />
          <meshStandardMaterial color="#ede6cf" />
        </mesh>
      ))}
      {stage >= 1 && (
        <group position={[1.8, 0.45, 0.6]}>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              position={[0, i === 2 ? 0.19 : 0, i === 2 ? 0.08 : i * 0.22]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.13, 0.13, 0.9, 10]} />
              <meshStandardMaterial color={wood} />
            </mesh>
          ))}
        </group>
      )}
      {stage >= 2 && (
        <group>
          {[
            [-0.95, -0.7],
            [0.95, -0.7],
            [-0.95, 0.65],
            [0.95, 0.65],
          ].map(([x, z], i) => (
            <Box
              key={i}
              position={[x, 1.19, z]}
              size={[0.16, 1.8, 0.16]}
              color={wood}
            />
          ))}
          <Box position={[0, 1.57, 0]} size={[2.5, 0.2, 1.85]} color={light} />
          {[-0.92, 0.92].map((x) => (
            <Box
              key={x}
              position={[x, 2.26, -0.64]}
              size={[0.13, 1.3, 0.13]}
              color={wood}
            />
          ))}
        </group>
      )}
      {stage >= 3 && (
        <group>
          {Array.from({ length: 8 }, (_, i) => (
            <Box
              key={i}
              position={[0, 1.72, -0.75 + i * 0.23]}
              size={[2.5, 0.1, 0.2]}
              color={i % 2 ? light : wood}
            />
          ))}
          <Box
            position={[0, 2.25, -0.7]}
            size={[2.05, 1.05, 0.12]}
            color={colors.yu || "#d2aa77"}
          />
          <Box
            position={[-0.99, 2.25, 0]}
            size={[0.12, 1.05, 1.4]}
            color={wood}
          />
          <Box
            position={[0.99, 2.25, 0]}
            size={[0.12, 1.05, 1.4]}
            color={wood}
          />
          <Box
            position={[-0.78, 2.25, 0.67]}
            size={[0.46, 1.05, 0.13]}
            color={light}
          />
          <Box
            position={[0.67, 2.25, 0.67]}
            size={[0.7, 1.05, 0.13]}
            color={light}
          />
          <Box
            position={[-0.15, 2.34, -0.61]}
            size={[0.54, 0.52, 0.04]}
            color="#659389"
          />
          <Box
            position={[-0.15, 2.34, -0.57]}
            size={[0.04, 0.55, 0.04]}
            color="#f2e6c9"
          />
          {Array.from({ length: 7 }, (_, i) => (
            <Box
              key={i}
              position={[0, 0.48 + i * 0.19, 1.44 - i * 0.085]}
              size={[0.66, 0.07, 0.14]}
              color={light}
            />
          ))}
          {[-0.35, 0.35].map((x) => (
            <Box
              key={x}
              position={[x, 1.02, 1.2]}
              size={[0.08, 1.62, 0.08]}
              rotation={[-0.43, 0, 0]}
              color={wood}
            />
          ))}
        </group>
      )}
      {stage >= 4 && (
        <group>
          <Box
            position={[-0.58, 3.03, 0]}
            size={[1.48, 0.13, 2.0]}
            rotation={[0, 0, 0.48]}
            color={colors.lin || "#82c6b8"}
          />
          <Box
            position={[0.58, 3.03, 0]}
            size={[1.48, 0.13, 2.0]}
            rotation={[0, 0, -0.48]}
            color={colors.lin || "#82c6b8"}
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <Box
              key={i}
              position={[-1.05 + i * 0.52, 1.99, 0.85]}
              size={[0.055, 0.5, 0.055]}
              color={light}
            />
          ))}
          <Box
            position={[0, 2.24, 0.85]}
            size={[2.35, 0.07, 0.08]}
            color={colors.chen || wood}
          />
        </group>
      )}
      {stage >= 5 && (
        <group>
          <Box
            position={[0.57, 1.9, 0.12]}
            size={[0.42, 0.3, 0.38]}
            color={colors.an || "#b6c788"}
          />
          <Box
            position={[-0.55, 1.97, 0.12]}
            size={[0.48, 0.09, 0.4]}
            color={light}
          />
          <Box
            position={[-0.55, 1.83, 0.12]}
            size={[0.08, 0.28, 0.08]}
            color={wood}
          />
        </group>
      )}
      {stage >= 6 &&
        [0, 1, 2].map((i) => (
          <group key={i} position={[1 + i * 0.42, 0.4, 1.6]}>
            <mesh>
              <sphereGeometry args={[0.12, 16, 16]} />
              <meshStandardMaterial color="#eac37b" />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <coneGeometry args={[0.055, 0.22, 8]} />
              <meshStandardMaterial color="#eac37b" />
            </mesh>
          </group>
        ))}
      {stage >= 7 && <group>
        {[-2,2].map(x=><Box key={x} position={[x,.95,1.9]} size={[.06,1.3,.06]} color={wood}/>)}
        <Box position={[0,1.57,1.9]} size={[4,.025,.025]} color="#82c6b8"/>
        {[-1.5,-.75,0,.75,1.5].map((x,i)=><mesh key={x} position={[x,1.4,1.9]}><sphereGeometry args={[.085,12,12]}/><meshStandardMaterial color={i%2?'#f1a6ca':'#f6e0a5'} emissive="#eacba0" emissiveIntensity={.15}/></mesh>)}
      </group>}
      {members.map((m, i) => (
        <Companion3D
          key={m.id}
          member={m}
          position={[
            [-1.2, 1.6, 0.9, -1.7][i],
            0.63,
            [1.1, -0.3, 1.4, -0.7][i],
          ]}
          task={
            tasks.find(
              (t) => t.assigneeId === m.id && t.status === "in_progress",
            )?.title || "No active tasks"
          }
        />
      ))}
    </group>
  );
}
