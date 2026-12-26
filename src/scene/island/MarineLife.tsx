import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Vector3,
} from "three";
import {
  swimPosition,
  terrainHeight,
  ANIMALS,
  type AnimalKind,
} from "./habitat";
import type { IslandNode } from "./islandConfig";

type V = [number, number, number];
function Oval({
  at = [0, 0, 0],
  scale,
  color,
  rough = 0.55,
}: {
  at?: V;
  scale: V;
  color: string;
  rough?: number;
}) {
  return (
    <mesh position={at} scale={scale} castShadow>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color={color} roughness={rough} />
    </mesh>
  );
}
function Curve({
  points,
  r = 0.008,
  color,
  opacity = 1,
}: {
  points: V[];
  r?: number;
  color: string;
  opacity?: number;
}) {
  const curve = useMemo(
    () => new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    [points],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, 20, r, 6, false]} />
      <meshStandardMaterial
        color={color}
        roughness={0.48}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity === 1}
      />
    </mesh>
  );
}
function Fin({
  points,
  color,
  opacity = 1,
}: {
  points: V[];
  color: string;
  opacity?: number;
}) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry(),
      v = points.flat(),
      indices = [];
    for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
    g.setAttribute("position", new Float32BufferAttribute(v, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [points]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        side={DoubleSide}
        // Solid fins must render in the same water transmission pass as the body.
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity === 1}
        roughness={0.46}
      />
    </mesh>
  );
}
function Eyes({
  at,
  spread,
  size = 0.014,
}: {
  at: V;
  spread: number;
  size?: number;
}) {
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * spread, at[1], at[2]]}>
          <Oval scale={[size * 0.48, size * 1.2, size * 1.2]} color="#d7b077" />
          <Oval
            at={[s * size * 0.3, 0, size * 0.12]}
            scale={[size * 0.35, size * 0.86, size * 0.86]}
            color="#263b38"
            rough={0.25}
          />
          <Oval
            at={[s * size * 0.53, size * 0.32, size * 0.33]}
            scale={[size * 0.16, size * 0.25, size * 0.25]}
            color="#fffcf3"
          />
        </group>
      ))}
    </>
  );
}
function Fish({ lane }: { lane: number }) {
  const color = ["#e69852", "#cf93b3", "#ecc85f"][lane],
    fin = ["#d88044", "#819caf", "#bc88bf"][lane];
  const height = lane === 2 ? 0.132 : 0.105;
  const width = 0.062;
  const length = 0.151;
  const flank = (y: number, z: number) =>
    width * Math.sqrt(Math.max(0, 1 - (y / height) ** 2 - (z / length) ** 2));
  return (
    <group name={["Clownfish", "Orchid Reef Fish", "Yellow Disc Fish"][lane]}>
      <mesh scale={[width, height, length]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial
          customProgramCacheKey={() => "fish-body-" + lane}
          color={color}
          roughness={0.48}
          onBeforeCompile={(shader) => {
            shader.vertexShader =
              "varying vec3 vFish;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\nvFish=position;",
              );
            shader.fragmentShader =
              "varying vec3 vFish;\n" + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <color_fragment>",
              `#include <color_fragment>
          float z=vFish.z+.07*sin(vFish.y*4.0);
          ${lane === 0 ? `float d=min(abs(z-.60),min(abs(z+.03),abs(z+.72)));float band=1.0-smoothstep(.12,.15,d);float rim=1.0-smoothstep(.17,.20,d);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.047,.043),rim);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.95,.85),band);` : `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.80,.75),(1.0-smoothstep(-.9,.2,vFish.y))*.34);`}
          vec2 scaleGrid=vec2(vFish.z*10.0,vFish.y*9.0);
          scaleGrid.x+=mod(floor(scaleGrid.y),2.0)*.5;
          vec2 cell=fract(scaleGrid)-.5;
          float arc=length(vec2(cell.x,cell.y+.18));
          float scales=(1.0-smoothstep(.015,.085,abs(arc-.36)))*
            smoothstep(-.88,-.66,vFish.z)*(1.0-smoothstep(.38,.60,vFish.z));
          diffuseColor.rgb*=1.0-scales*.08;
        `,
            );
          }}
        />
      </mesh>
      <Eyes at={[0, 0.025, 0.098]} spread={flank(0.025, 0.098)} size={0.014} />
      <Oval
        at={[0, -0.025, 0.15]}
        scale={[0.021, 0.018, 0.021]}
        color={color}
      />
      <Curve
        points={[
          [-0.016, -0.026, 0.166],
          [0, -0.03, 0.17],
          [0.016, -0.026, 0.166],
        ]}
        r={0.0024}
        color="#99654e"
      />
      {[-1, 1].map((s) => (
        <Curve
          key={s}
          points={[
            [s * flank(0.047, 0.077), 0.047, 0.077],
            [s * flank(0, 0.067), 0, 0.067],
            [s * flank(-0.047, 0.06), -0.047, 0.06],
          ]}
          r={0.0028}
          color={lane === 0 ? "#9a5634" : "#a77a88"}
        />
      ))}
      <group name="tail" position={[0, 0, -0.124]}>
        <Fin
          points={[
            [0, 0, 0],
            [0, 0.066, -0.105],
            [0, -0.066, -0.105],
          ]}
          color={fin}
        />
        {[-1, -0.5, 0, 0.5, 1].map((n) => (
          <Curve
            key={n}
            points={[
              [0, 0, 0],
              [0, n * 0.029, -0.05],
              [0, n * 0.061, -0.1],
            ]}
            r={0.0018}
            color={lane === 0 ? "#734e34" : "#d3c5d4"}
          />
        ))}
        <Curve
          points={[
            [0, -0.065, -0.104],
            [0, 0, -0.104],
            [0, 0.065, -0.104],
          ]}
          r={0.0035}
          color={lane === 0 ? "#414b3c" : fin}
        />
      </group>
      <Fin
        points={[
          [0, height * 0.7, 0.08],
          [0, height + 0.025, 0.035],
          [0, height + 0.016, -0.09],
          [0, height * 0.45, -0.13],
        ]}
        color={fin}
      />
      <Fin
        points={[
          [0, -height * 0.55, 0.04],
          [0, -height - 0.02, -0.04],
          [0, -height * 0.8, -0.12],
          [0, -height * 0.2, -0.14],
        ]}
        color={fin}
      />
      {[-0.07, -0.04, -0.01, 0.02].map((z) => (
        <Curve
          key={z}
          points={[
            [0, height * 0.7, z],
            [0, height + 0.018, z - 0.013],
          ]}
          r={0.0015}
          color="#e3c0bb"
        />
      ))}
      {[-1, 1].map((s) => (
        <group key={s} name="pectoral" position={[s * (flank(-0.007, 0.058) - 0.005), -0.007, 0.058]}>
          <Fin
            points={[
              [0, 0, 0],
              [s * 0.055, -0.015, -0.025],
              [s * 0.064, -0.047, -0.066],
              [0, -0.04, -0.032],
            ]}
            color={fin}
          />
        </group>
      ))}
      {lane === 2 &&
        [-1, 1].map((s) => (
          <Curve
            key={s}
            points={[
              [s * 0.018, -0.1, 0.035],
              [s * 0.025, -0.15, 0.013],
              [s * 0.022, -0.158, -0.045],
            ]}
            r={0.003}
            color="#af83b1"
          />
        ))}
    </group>
  );
}
function Turtle() {
  return (
    <group name="Sea Turtle">
      <Oval scale={[0.22, 0.1, 0.25]} color="#739b7d" />
      <Oval at={[0, -0.035, 0]} scale={[0.2, 0.038, 0.23]} color="#d4d2a7" />
      {[
        [-0.085, -0.09],
        [0.085, -0.09],
        [-0.09, 0.065],
        [0.09, 0.065],
        [0, -0.03],
        [0, 0.16],
      ].map(([x, z], i) => {
        const points: V[] = Array.from({ length: 7 }, (_, j) => {
          const a = (j * Math.PI) / 3,
            px = x + Math.cos(a) * 0.063,
            pz = z + Math.sin(a) * 0.059;
          return [
            px,
            0.1 *
              Math.sqrt(Math.max(0, 1 - (px / 0.22) ** 2 - (pz / 0.25) ** 2)) +
              0.003,
            pz,
          ];
        });
        return (
          <Curve
            key={i}
            points={points}
            r={0.0035}
            color={i % 2 ? "#bac9a3" : "#526f57"}
          />
        );
      })}
      <Oval
        at={[0, -0.007, 0.25]}
        scale={[0.052, 0.041, 0.071]}
        color="#9fbb91"
      />
      <Oval
        at={[0, 0.003, 0.32]}
        scale={[0.07, 0.054, 0.085]}
        color="#b3c69b"
      />
      <Eyes at={[0, 0.025, 0.36]} spread={0.054} size={0.011} />
      <Curve
        points={[
          [-0.031, -0.014, 0.389],
          [0, -0.02, 0.4],
          [0.031, -0.014, 0.389],
        ]}
        r={0.002}
        color="#6d8b68"
      />
      <Curve
        points={[
          [0, -0.02, -0.21],
          [0.01, -0.03, -0.27],
          [0, -0.025, -0.3],
        ]}
        r={0.017}
        color="#9aaf89"
      />
      {[-1, 1].flatMap((s) =>
        [-1, 1].map((f) => (
          <group
            key={`${s},${f}`}
            name="flipper"
            position={[s * 0.17, -0.016, f * 0.135]}
          >
            <Fin
              points={[
                [0, 0.01, 0],
                [s * 0.16, -0.014, f * 0.055],
                [s * 0.17, -0.025, -f * 0.024],
                [s * 0.055, -0.025, -f * 0.08],
                [0, 0, -f * 0.04],
              ]}
              color="#a5be94"
              opacity={1}
            />
            <Curve
              points={[
                [0, 0, 0],
                [s * 0.07, 0, f * 0.011],
                [s * 0.155, -0.015, f * 0.03],
              ]}
              r={0.005}
              color="#7c9a7e"
            />
          </group>
        )),
      )}
    </group>
  );
}
function Octopus() {
  return (
    <group name="Octopus">
      <Oval at={[0, 0.055, 0]} scale={[0.106, 0.148, 0.11]} color="#c389ad" />
      <Oval
        at={[0, -0.03, 0.028]}
        scale={[0.087, 0.055, 0.087]}
        color="#ddb0bd"
      />
      <Eyes at={[0, 0.034, 0.066]} spread={0.08} size={0.019} />
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 4, 0]}>
          <group name="arm" position={[0, -0.025, 0]}>
            <Curve
              points={[
                [0, 0, 0.06],
                [0.01, -0.046, 0.13],
                [0.025, -0.057, 0.2],
                [0.05, -0.018, 0.24],
                [0.073, 0.01, 0.226],
              ]}
              r={0.021}
              color="#cb95b2"
            />
            <Curve
              points={[
                [0.05, -0.018, 0.24],
                [0.073, 0.01, 0.226],
                [0.071, 0.023, 0.208],
              ]}
              r={0.011}
              color="#d5a1b9"
            />
            {[0, 1, 2, 3, 4].flatMap((j) =>
              [-1, 1].map((s) => (
                <mesh
                  key={`${j},${s}`}
                  position={[
                    s * 0.009 + j * 0.004,
                    -0.061 - j * 0.004,
                    0.092 + j * 0.024,
                  ]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <torusGeometry args={[0.0055, 0.002, 5, 8]} />
                  <meshStandardMaterial color="#f0d1d6" />
                </mesh>
              )),
            )}
          </group>
        </group>
      ))}
      {[-0.05, 0, 0.045].map((x, i) => (
        <Oval
          key={x}
          at={[x, 0.132 + i * 0.005, 0.066]}
          scale={[0.012, 0.011, 0.008]}
          color="#e2b1c4"
        />
      ))}
    </group>
  );
}
function Seahorse() {
  const tail: V[] = Array.from({ length: 19 }, (_, i) => {
    const a = (i / 18) * Math.PI * 1.7,
      r = 0.065 * (1 - i / 25);
    return [0, -0.138 - Math.sin(a) * r, -0.036 + Math.cos(a) * r];
  });
  return (
    <group name="Seahorse">
      <Oval at={[0, -0.034, 0]} scale={[0.044, 0.088, 0.052]} color="#dbb56b" />
      <Curve
        points={[
          [0, -0.07, -0.013],
          [0, 0.035, -0.02],
          [0, 0.1, -0.042],
          [0, 0.153, -0.008],
          [0, 0.145, 0.041],
        ]}
        r={0.029}
        color="#e0b975"
      />
      <Curve
        points={[
          [0, 0.143, 0.036],
          [0, 0.135, 0.075],
          [0, 0.125, 0.12],
        ]}
        r={0.017}
        color="#e7c38a"
      />
      <Eyes at={[0, 0.154, 0.025]} spread={0.023} size={0.012} />
      <group name="curl">
        <Curve points={tail} r={0.0085} color="#dab47b" />
      </group>
      {Array.from({ length: 7 }, (_, i) => (
        <Oval
          key={i}
          at={[0, 0.105 - i * 0.029, -0.057]}
          scale={[0.021, 0.009, 0.016]}
          color="#b6976b"
        />
      ))}
      {[-0.07, -0.03, 0.01].map((y) => (
        <Curve
          key={y}
          points={[
            [-0.035, y, 0.025],
            [0, y - 0.008, 0.053],
            [0.035, y, 0.025],
          ]}
          r={0.003}
          color="#c59c60"
        />
      ))}
      <group name="tiny-fin">
        <Fin
          points={[
            [0, 0.02, -0.035],
            [0, 0.025, -0.094],
            [0, -0.038, -0.07],
            [0, -0.055, -0.02],
          ]}
          color="#efd2a1"
          opacity={0.65}
        />
      </group>
    </group>
  );
}
function Crab() {
  return (
    <group name="Crab">
      <Oval scale={[0.116, 0.047, 0.091]} color="#cc9176" />
      <Oval at={[0, -0.032, 0]} scale={[0.1, 0.025, 0.078]} color="#e3bca0" />
      {[-1, 1].flatMap((s) =>
        [0, 1, 2, 3].map((j) => (
          <group
            key={`${s},${j}`}
            name="leg"
            userData={{ side: s, index: j }}
            position={[s * 0.08, -0.013, 0.066 - j * 0.044]}
          >
            <Curve
              points={[
                [0, 0, 0],
                [s * 0.07, 0.012, 0.018 - j * 0.011],
                [s * 0.145, -0.07, 0.031 - j * 0.016],
                [s * 0.158, -0.107, 0.04 - j * 0.017],
              ]}
              r={0.009}
              color="#cd937b"
            />
            <Oval
              at={[s * 0.07, 0.012, 0.018 - j * 0.011]}
              scale={[0.014, 0.014, 0.014]}
              color="#e4ad8c"
            />
          </group>
        )),
      )}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Curve
            points={[
              [s * 0.055, 0.022, 0.06],
              [s * 0.067, 0.06, 0.089],
              [s * 0.07, 0.08, 0.09],
            ]}
            r={0.007}
            color="#d9a381"
          />
          <Oval
            at={[s * 0.07, 0.08, 0.092]}
            scale={[0.01, 0.012, 0.01]}
            color="#3e554b"
          />
          <group name="claw" position={[s * 0.1, 0, 0.06]}>
            <Curve
              points={[
                [0, 0, 0],
                [s * 0.058, 0.018, 0.048],
                [s * 0.065, 0.038, 0.098],
              ]}
              r={0.017}
              color="#cf8f6e"
            />
            <Oval
              at={[s * 0.062, 0.04, 0.11]}
              scale={[0.034, 0.023, 0.046]}
              color="#d9926c"
            />
            <Curve
              points={[
                [s * 0.038, 0.041, 0.13],
                [s * 0.032, 0.043, 0.163],
                [s * 0.052, 0.043, 0.177],
              ]}
              r={0.009}
              color="#e4b491"
            />
            <Curve
              points={[
                [s * 0.083, 0.04, 0.133],
                [s * 0.088, 0.044, 0.164],
                [s * 0.067, 0.044, 0.177],
              ]}
              r={0.009}
              color="#e4b491"
            />
          </group>
        </group>
      ))}
    </group>
  );
}
function Jellyfish() {
  return (
    <group name="Jellyfish">
      <group name="bell">
        <mesh scale={[0.175, 0.14, 0.175]}>
          <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial
            color="#dfb2d0"
            roughness={0.21}
            transparent
            opacity={0.43}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <Oval at={[0, 0.034, 0]} scale={[0.07, 0.045, 0.07]} color="#d197b8" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return (
            <Oval
              key={i}
              at={[Math.cos(a) * 0.16, 0.003, Math.sin(a) * 0.16]}
              scale={[0.018, 0.011, 0.018]}
              color="#e8c0d3"
            />
          );
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 2.4,
            r = 0.08 + Math.sin(i) * 0.025;
          return (
            <Oval
              key={i}
              at={[Math.cos(a) * r, 0.115, Math.sin(a) * r]}
              scale={[0.011, 0.006, 0.011]}
              color="#f3e5dd"
            />
          );
        })}
      </group>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6,
          r = i < 6 ? 0.075 : 0.14;
        return (
          <group
            key={i}
            name="tentacle"
            position={[Math.cos(a) * r, 0, Math.sin(a) * r]}
          >
            <Curve
              points={[
                [0, 0, 0],
                [Math.cos(a) * 0.018, -0.11, 0.02],
                [Math.sin(a) * 0.025, -0.25, -0.015],
                [Math.cos(a) * 0.038, -(i < 6 ? 0.4 : 0.32), 0.023],
              ]}
              r={i < 6 ? 0.009 : 0.003}
              color={i < 6 ? "#d797be" : "#e9b8d1"}
              opacity={0.72}
            />
          </group>
        );
      })}
    </group>
  );
}
function Animal({
  kind,
  lane,
  animate,
}: {
  kind: AnimalKind;
  lane: number;
  animate: boolean;
}) {
  const root = useRef<Group>(null),
    clock = useRef(0);
  const foot = useMemo(() => new Vector3(), []),
    up = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    if (animate) clock.current += Math.min(delta, 0.05);
    const t = clock.current,
      at = swimPosition(kind, t, lane),
      next = swimPosition(kind, t + 0.02, lane);
    if (!root.current) return;
    root.current.position.set(...at);
    root.current.rotation.y =
      kind === "fish" || kind === "turtle"
        ? Math.atan2(next[0] - at[0], next[2] - at[2])
        : kind === "seahorse"
          ? Math.PI * 0.6
          : kind === "crab"
            ? 0
            : Math.sin(t * 0.2) * 0.08;
    if (kind === "crab") {
      const dx =
        (terrainHeight(at[0] + 0.03, at[2]) -
          terrainHeight(at[0] - 0.03, at[2])) /
        0.06;
      const dz =
        (terrainHeight(at[0], at[2] + 0.03) -
          terrainHeight(at[0], at[2] - 0.03)) /
        0.06;
      root.current.rotation.x = Math.max(-0.2, Math.min(0.2, -Math.atan(dz)));
      root.current.rotation.z = Math.max(-0.2, Math.min(0.2, Math.atan(dx)));
      up.set(0, 1, 0).applyQuaternion(root.current.quaternion);
    }
    let n = 0;
    root.current.traverse((obj) => {
      if (obj.name === "tail") obj.rotation.y = Math.sin(t * 8 + lane) * 0.28;
      if (obj.name === "pectoral")
        obj.rotation.y = Math.sin(t * 7 + lane) * 0.16;
      if (obj.name === "flipper") obj.rotation.z = Math.sin(t * 3 + n++) * 0.17;
      if (obj.name === "arm") {
        obj.rotation.x = Math.sin(t * 2.3 + n) * 0.1;
        obj.rotation.y = Math.sin(t * 1.7 + n++) * 0.08;
      }
      if (obj.name === "tiny-fin") obj.rotation.y = Math.sin(t * 12) * 0.23;
      if (obj.name === "curl") obj.rotation.y = Math.sin(t * 1.6) * 0.055;
      if (obj.name === "bell") {
        const k = Math.sin(t * Math.PI * 0.8);
        obj.scale.set(1 + k * 0.06, 1 - k * 0.09, 1 + k * 0.06);
      }
      if (obj.name === "tentacle")
        obj.rotation.z = Math.sin(t * 2.5 + n++) * 0.065;
      if (obj.name === "claw") obj.rotation.y = Math.sin(t * 2.2 + n++) * 0.055;
      if (obj.name === "leg") {
        const s = obj.userData.side,
          j = obj.userData.index;
        foot
          .set(s * 0.238, -0.12, 0.106 - j * 0.061)
          .applyQuaternion(root.current!.quaternion);
        const ground = terrainHeight(at[0] + foot.x, at[2] + foot.z);
        obj.position.y =
          -0.013 +
          (ground + 0.009 - at[1] - foot.y) / up.y +
          Math.max(0, Math.sin(t * 5 + (j * Math.PI) / 2 + s)) * 0.018;
      }
    });
  });
  return (
    <group
      ref={root}
      position={swimPosition(kind, 0, lane)}
      name={`marine-${kind}-${lane}`}
    >
      {kind === "fish" ? (
        <Fish lane={lane} />
      ) : kind === "turtle" ? (
        <Turtle />
      ) : kind === "octopus" ? (
        <Octopus />
      ) : kind === "seahorse" ? (
        <Seahorse />
      ) : kind === "crab" ? (
        <Crab />
      ) : (
        <Jellyfish />
      )}
    </group>
  );
}
export function MarineLife({
  node,
  animate,
}: {
  node: IslandNode;
  animate: boolean;
}) {
  return node >= 0.6 ? (
    <group name="marine-life">
      {ANIMALS.slice(0, node === 1 ? 8 : 4).map((a) => (
        <Animal
          key={`${a.kind}-${a.lane}`}
          kind={a.kind}
          lane={a.lane}
          animate={animate}
        />
      ))}
    </group>
  ) : null;
}
