import { Suspense, useEffect, useMemo } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Quaternion,
  Shape,
  Vector3,
} from "three";
import { CloudLayer } from "./CloudLayer";
import { IslandWater } from "./IslandWater";
import { terrainHeight, DOCK_POSITION } from "./habitat";
import { IslandMaterials, SandMaterial, WoodMaterial } from "./materials";
import { islandGeometry, palmLeafGeometry, segmentTransform } from "./geometry";
import {
  PALETTE as C,
  type IslandNode,
  type IslandProgress,
} from "./islandConfig";

type Vec3 = [number, number, number];
function Box({
  at,
  size,
  color,
  rotation = [0, 0, 0],
}: {
  at: Vec3;
  size: Vec3;
  color: string;
  rotation?: Vec3;
}) {
  return (
    <RoundedBox
      args={size}
      radius={Math.min(...size) * 0.14}
      smoothness={2}
      position={at}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <WoodMaterial color={color} />
    </RoundedBox>
  );
}
function Rock({
  at,
  scale = [1, 1, 1],
  color = C.rock,
}: {
  at: Vec3;
  scale?: Vec3;
  color?: string;
}) {
  return (
    <mesh
      position={[at[0], terrainHeight(at[0], at[2]) + scale[1] * 0.17, at[2]]}
      scale={scale}
      rotation={[0.15, at[0], 0.1]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[0.3, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </mesh>
  );
}
function Stem({
  a,
  b,
  radius = 0.06,
  color = C.wood,
}: {
  a: Vec3;
  b: Vec3;
  radius?: number;
  color?: string;
}) {
  const { midpoint, length, direction } = segmentTransform(a, b);
  const quaternion = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    direction,
  );
  return (
    <mesh position={midpoint} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius * 0.76, radius, length, 7]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Plant({ at, size = 1 }: { at: Vec3; size?: number }) {
  return (
    <group position={at} scale={size}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 1.7) * 0.06, 0.13, Math.sin(i * 1.7) * 0.06]}
          rotation={[0.35 * Math.cos(i), i, 0.3 * Math.sin(i)]}
          scale={[0.65, 1.8, 0.4]}
          castShadow
        >
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color={i % 2 ? "#a5ba74" : "#668f53"} />
        </mesh>
      ))}
    </group>
  );
}

function Beach({ node }: { node: IslandNode }) {
  const geometry = useMemo(() => islandGeometry(node >= 0.3), [node >= 0.3]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group name="island-beach">
      <mesh geometry={geometry} receiveShadow castShadow>
        <SandMaterial finished={node === 1} />
      </mesh>
      {node >= 0.6 && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Rock
              key={i}
              at={[-0.23 + Math.sin(i * 0.7) * 0.15, 0.27, 0.83 + i * 0.115]}
              scale={[0.36, 0.12, 0.26]}
              color="#d2c5a9"
            />
          ))}
        </>
      )}
      {node === 1 && (
        <group name="beach-shells">
          {[
            [1.05, 0.27, 0.92],
            [-1.2, 0.25, 0.9],
            [1.75, 0.16, -0.2],
            [-0.8, 0.21, 1.25],
          ].map((at, i) => (
            <mesh
              key={i}
              position={[at[0], terrainHeight(at[0], at[2]) + 0.025, at[2]]}
              rotation={[-Math.PI / 2, 0, i]}
              scale={[1, 0.8, 0.4]}
              castShadow
            >
              <sphereGeometry args={[0.08, 7, 4, 0, Math.PI]} />
              <meshStandardMaterial color={i % 2 ? "#fff9ef" : "#efc9c1"} />
            </mesh>
          ))}
          <group position={[0.8, terrainHeight(0.8, 1.12) + 0.015, 1.12]}>
            {[0, 1, 2, 3, 4].map((i) => (
              <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]}>
                  <coneGeometry args={[0.035, 0.15, 4]} />
                  <meshStandardMaterial color="#e4b6ad" />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  );
}

function BeachTowel() {
  const geometry = useMemo(() => {
    const g = new BufferGeometry(),
      v: number[] = [],
      idx: number[] = [];
    for (let j = 0; j <= 12; j++)
      for (let i = 0; i <= 8; i++) {
        const u = (i / 8 - 0.5) * 0.35,
          w = (j / 12 - 0.5) * 0.55,
          x = 0.72 + u * Math.cos(-0.3) + w * Math.sin(-0.3),
          z = 0.75 - u * Math.sin(-0.3) + w * Math.cos(-0.3);
        v.push(x, terrainHeight(x, z) + 0.013, z);
      }
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 8; i++) {
        const k = j * 9 + i;
        idx.push(k, k + 9, k + 1, k + 1, k + 9, k + 10);
      }
    g.setAttribute("position", new Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#e9c2cd" roughness={1} side={DoubleSide} />
    </mesh>
  );
}
function GroundStep({
  z,
  top,
  width,
  depth,
}: {
  z: number;
  top: number;
  width: number;
  depth: number;
}) {
  const base =
    Math.min(
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b) =>
          terrainHeight(-0.1 + (a * width) / 2, z - 0.35 + (b * depth) / 2),
        ),
      ),
    ) - 0.008;
  const height = top + 0.26 - base;
  return (
    <Box
      at={[0.2, top - height / 2, z]}
      size={[width, height, depth]}
      color={C.woodLight}
    />
  );
}

function House({ node }: { node: IslandNode }) {
  const gable = useMemo(
    () =>
      new Shape().moveTo(-0.79, 0).lineTo(0.79, 0).lineTo(0, 0.5).closePath(),
    [],
  );
  return (
    <group name="island-house" position={[-0.3, 0.26, -0.35]}>
      {node === 0 && (
        <>
          <Line
            points={[
              [-0.86, 0.015, -0.62],
              [0.86, 0.015, -0.62],
              [0.86, 0.015, 0.68],
              [-0.86, 0.015, 0.68],
              [-0.86, 0.015, -0.62],
            ]}
            color="#b8a484"
            lineWidth={1.5}
          />
          {[-0.86, 0.86].flatMap((x) =>
            [-0.62, 0.68].map((z) => (
              <Box
                key={`${x}-${z}`}
                at={[x, 0.09, z]}
                size={[0.055, 0.18, 0.055]}
                color={C.wood}
              />
            )),
          )}
        </>
      )}
      {node >= 0.3 && (
        <>
          {[-0.72, 0.72].flatMap((x) =>
            [-0.52, 0.52].map((z) => (
              <Box
                key={`${x}-${z}`}
                at={[x, 0.12, z]}
                size={[0.17, 0.24, 0.17]}
                color="#ad875f"
              />
            )),
          )}
          <Box
            at={[0, 0.23, 0.12]}
            size={[1.8, 0.14, 1.6]}
            color={C.woodLight}
          />
          {[-0.76, 0.76].flatMap((x) =>
            [-0.5, 0.55].map((z) => (
              <Box
                key={`${x}-${z}`}
                at={[x, 0.8, z]}
                size={[0.085, 1.05, 0.085]}
                color={C.wood}
              />
            )),
          )}
          <Box at={[0, 1.3, -0.5]} size={[1.65, 0.07, 0.09]} color={C.wood} />
          <Box at={[0, 1.3, 0.55]} size={[1.65, 0.07, 0.09]} color={C.wood} />
        </>
      )}
      {node >= 0.6 && (
        <>
          <Box at={[0, 0.81, 0]} size={[1.52, 1.02, 1.1]} color={C.ivory} />
          {[-1, 1].map((side) => (
            <group key={side}>
              <Box
                at={[side * 0.46, 1.56, 0]}
                size={[1.12, 0.105, 1.56]}
                color={side === 1 ? "#679b87" : "#8db6a0"}
                rotation={[0, 0, -side * 0.52]}
              />
              {[-0.63, -0.42, -0.21, 0, 0.21, 0.42, 0.63].map((z) => (
                <Box
                  key={z}
                  at={[side * 0.46, 1.622, z]}
                  size={[1.13, 0.025, 0.026]}
                  color="#507d68"
                  rotation={[0, 0, -side * 0.52]}
                />
              ))}
              <Box
                at={[side * 0.795, 0.84, 0.005]}
                size={[0.06, 1.06, 1.2]}
                color="#e7dfc9"
              />
            </group>
          ))}
          <Box at={[0, 1.86, 0]} size={[0.09, 0.08, 1.64]} color="#456f5d" />
          {[-0.556, 0.556].map((z) => (
            <mesh key={z} position={[0, 1.31, z]}>
              <shapeGeometry args={[gable]} />
              <meshStandardMaterial color={C.ivory} side={DoubleSide} />
            </mesh>
          ))}
          {[0.52, 0.72, 0.92, 1.12].map((y) => (
            <Box
              key={y}
              at={[0, y, 0.558]}
              size={[1.48, 0.015, 0.012]}
              color="#dfdecf"
            />
          ))}
        </>
      )}
      {node === 1 && (
        <>
          <Box
            at={[0.22, 0.7, 0.586]}
            size={[0.42, 0.79, 0.065]}
            color={C.wood}
          />
          <Box
            at={[0.22, 0.74, 0.623]}
            size={[0.31, 0.64, 0.025]}
            color="#e9ceb0"
          />
          <mesh position={[0.33, 0.7, 0.644]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#78998a" metalness={0.3} />
          </mesh>
          <Box
            at={[-0.44, 0.95, 0.588]}
            size={[0.39, 0.44, 0.075]}
            color={C.wood}
          />
          <Box
            at={[-0.44, 0.96, 0.63]}
            size={[0.31, 0.35, 0.025]}
            color="#a9d7ce"
          />
          <Box
            at={[-0.44, 0.96, 0.65]}
            size={[0.025, 0.35, 0.02]}
            color={C.ivory}
          />
          <Box
            at={[-0.44, 0.96, 0.65]}
            size={[0.32, 0.023, 0.02]}
            color={C.ivory}
          />
          <Box
            at={[0.813, 0.92, 0]}
            size={[0.045, 0.42, 0.52]}
            color={C.wood}
          />
          <Box
            at={[0.839, 0.92, 0]}
            size={[0.014, 0.33, 0.43]}
            color="#a9d7ce"
          />
          <Box
            at={[0.85, 0.92, 0]}
            size={[0.018, 0.35, 0.025]}
            color={C.ivory}
          />
          {[-0.65, -0.4, -0.15, 0.1, 0.35, 0.6].map((x) => (
            <Box
              key={x}
              at={[x, 0.31, 0.78]}
              size={[0.2, 0.025, 0.34]}
              color="#e7d0ac"
            />
          ))}
          <GroundStep z={1.03} top={0.185} width={0.57} depth={0.26} />
          <GroundStep z={1.19} top={0.0925} width={0.61} depth={0.18} />
          {[-0.78, 0.78].map((x) => (
            <group key={x}>
              <Box
                at={[x, 0.57, 0.82]}
                size={[0.05, 0.51, 0.05]}
                color={C.ivory}
              />
              <Box
                at={[x, 0.79, 0.74]}
                size={[0.06, 0.06, 0.34]}
                color={C.ivory}
              />
            </group>
          ))}
          <Box
            at={[-0.6, 0.39, 0.81]}
            size={[0.29, 0.14, 0.18]}
            color={C.pink}
          />
          <Plant at={[-0.6, 0.46, 0.81]} size={0.75} />
        </>
      )}
    </group>
  );
}

function Palm({
  at,
  scale = 1,
  leaves,
  lush,
}: {
  at: Vec3;
  scale?: number;
  leaves: boolean;
  lush: boolean;
}) {
  const leaf = useMemo(() => palmLeafGeometry(), []);
  useEffect(() => () => leaf.dispose(), [leaf]);
  const trunk: Vec3[] = [
    [0, 0, 0],
    [0.03, 0.5, 0],
    [0.13, 1.05, 0],
    [0.3, 1.55, 0.03],
    [0.48, 2.08, 0.08],
  ];
  return (
    <group position={at} scale={scale}>
      {trunk.slice(0, -1).map((point, i) => (
        <Stem
          key={i}
          a={point}
          b={trunk[i + 1]}
          radius={0.12 - i * 0.013}
          color={i % 2 ? "#ad7f53" : "#c79b65"}
        />
      ))}
      {leaves && (
        <group position={trunk[4]}>
          {Array.from({ length: lush ? 9 : 6 }, (_, i) => (
            <mesh
              key={i}
              geometry={leaf}
              rotation={[
                0,
                (i * Math.PI * 2) / (lush ? 9 : 6),
                i % 2 ? 0.12 : -0.1,
              ]}
              scale={[i % 2 ? 0.9 : 1.1, 1, 1]}
              castShadow
            >
              <meshStandardMaterial
                vertexColors
                side={DoubleSide}
                roughness={0.8}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.08, 0]} castShadow>
            <sphereGeometry args={[0.18, 7, 5]} />
            <meshStandardMaterial color="#7e9b55" />
          </mesh>
          {lush &&
            [-0.1, 0.07, 0.15].map((x, i) => (
              <mesh key={x} position={[x, -0.08, i * 0.07 - 0.07]}>
                <sphereGeometry args={[0.11, 7, 5]} />
                <meshStandardMaterial color="#c1a573" />
              </mesh>
            ))}
        </group>
      )}
    </group>
  );
}
function Palms({ node }: { node: IslandNode }) {
  const sites: Vec3[] = [
    [-1.52, 0.23, -0.51],
    [1.26, 0.24, -0.72],
    [1.45, 0.18, 0.4],
  ];
  return (
    <group name="island-palms">
      {node === 0
        ? sites.map((at, i) => (
            <mesh
              key={i}
              position={[at[0], terrainHeight(at[0], at[2]) + 0.008, at[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.14, 0.18, 12]} />
              <meshStandardMaterial color="#91ab67" side={DoubleSide} />
            </mesh>
          ))
        : sites
            .slice(0, node === 1 ? 3 : 2)
            .map((at, i) => (
              <Palm
                key={i}
                at={[at[0], terrainHeight(at[0], at[2]) - 0.018, at[2]]}
                scale={[1.15, 0.95, 0.58][i]}
                leaves={node >= 0.6}
                lush={node === 1}
              />
            ))}
    </group>
  );
}

function Details({
  node,
  animate,
  showClouds,
}: {
  node: IslandNode;
  animate: boolean;
  showClouds: boolean;
}) {
  return (
    <group name="island-details">
      <Rock at={[-1.55, 0.27, 0.5]} scale={[1, 0.7, 0.9]} />
      <Rock at={[1.25, 0.25, 0.67]} scale={[0.6, 0.55, 0.8]} />
      {node >= 0.3 && (
        <>
          <Rock
            at={[-1.8, 0.29, 0.26]}
            scale={[0.8, 1.3, 0.8]}
            color="#b7c5c0"
          />
          <Rock
            at={[-1.42, 0.33, 0.28]}
            scale={[0.6, 1, 0.65]}
            color="#ccd2bf"
          />
          <Plant at={[-1.63, terrainHeight(-1.63, 0.07) - 0.015, 0.07]} />
          <Plant
            at={[1.3, terrainHeight(1.3, -0.3) - 0.015, -0.3]}
            size={0.9}
          />
          <Plant at={[-0.9, terrainHeight(-0.9, -1) - 0.015, -1]} size={0.6} />
        </>
      )}
      {node >= 0.6 && (
        <>
          {showClouds && (
            <Suspense fallback={null}>
              <CloudLayer animate={animate} lush={node === 1} />
            </Suspense>
          )}
          <BeachTowel />
        </>
      )}
      {node === 1 && (
        <group position={DOCK_POSITION} rotation={[0, -0.2, 0]}>
          {[-0.22, 0.22].flatMap((x) =>
            [-0.1, 0.55].map((z) => (
              <Stem
                key={`${x}-${z}`}
                a={[x, -1.11, z]}
                b={[x, 0.18, z]}
                radius={0.055}
              />
            )),
          )}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <Box
              key={i}
              at={[0, 0.12, -0.17 + i * 0.13]}
              size={[0.65, 0.07, 0.105]}
              color={i % 2 ? "#d9bc94" : "#e5cdab"}
            />
          ))}
          <mesh position={[0.31, 0.08, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.12, 0.035, 6, 20]} />
            <meshStandardMaterial color="#efc1c7" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Reusable scene content. Preview UI owns interaction mode and animation preferences. */
export function IslandScene({
  progress,
  animate = true,
  onRipple,
  showClouds = true,
}: {
  showClouds?: boolean;
  progress: IslandProgress;
  animate?: boolean;
  onRipple?: (active: boolean) => void;
}) {
  return (
    <IslandMaterials caustics={progress.water >= 0.6}>
      <group
        name="island-scene"
        position={[0, -0.3, 0]}
        onPointerDown={() => {}}
        onPointerMove={() => {}}
      >
        <group userData={{ sceneModule: "beach" }}>
          <Beach node={progress.beach} />
        </group>
        <group userData={{ sceneModule: "house" }}>
          <House node={progress.house} />
        </group>
        <group userData={{ sceneModule: "palms" }}>
          <Palms node={progress.palms} />
        </group>
        <group userData={{ sceneModule: "details" }}>
          <Details
            node={progress.details}
            animate={animate}
            showClouds={showClouds}
          />
        </group>
        <group userData={{ sceneModule: "water" }}>
          <IslandWater
            node={progress.water}
            animate={animate}
            onRipple={onRipple}
          />
        </group>
      </group>
    </IslandMaterials>
  );
}
