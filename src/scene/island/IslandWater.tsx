import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  Vector4,
  DataTexture,
  FloatType,
  RGBAFormat,
  LinearFilter,
  DoubleSide,
  FrontSide,
} from "three";
import {
  HALF_X,
  HALF_Z,
  WATER_LEVEL,
  terrainHeight,
  waterHeight,
  waterMask,
  RIPPLE_LIFETIME,
} from "./habitat";
import type { IslandNode } from "./islandConfig";
import { MarineLife } from "./MarineLife";
import { useWaterBinding } from "./IslandInteraction";

function heightTexture() {
  const n = 256,
    data = new Float32Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -HALF_X + (i / (n - 1)) * HALF_X * 2,
        z = -HALF_Z + (j / (n - 1)) * HALF_Z * 2,
        k = (j * n + i) * 4;
      data[k] = terrainHeight(x, z);
      data[k + 1] = waterHeight(x, z);
      data[k + 2] = waterMask(x, z);
      data[k + 3] = 1;
    }
  const t = new DataTexture(data, n, n, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
function surfaceGeometry() {
  const g = new BufferGeometry(),
    vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    n = 150,
    m = 116;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const x = -HALF_X + (i / n) * HALF_X * 2,
        z = -HALF_Z + (j / m) * HALF_Z * 2;
      vertices.push(x, waterHeight(x, z), z);
      uv.push(i / n, j / m);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
    }
  g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function sideGeometry() {
  const g = new BufferGeometry(),
    v: number[] = [],
    idx: number[] = [];
  const edges = [
    [-HALF_X, -HALF_Z, HALF_X, -HALF_Z],
    [HALF_X, -HALF_Z, HALF_X, HALF_Z],
    [HALF_X, HALF_Z, -HALF_X, HALF_Z],
    [-HALF_X, HALF_Z, -HALF_X, -HALF_Z],
  ];
  edges.forEach(([x0, z0, x1, z1]) => {
    const base = v.length / 3;
    for (let i = 0; i <= 100; i++) {
      const x = x0 + ((x1 - x0) * i) / 100,
        z = z0 + ((z1 - z0) * i) / 100;
      v.push(x, waterHeight(x, z), z, x, terrainHeight(x, z) - 0.008, z);
    }
    for (let i = 0; i < 100; i++) {
      const k = base + i * 2;
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  });
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const waveCode = `
 uniform float uTime; uniform float uActive; uniform vec4 uRipples[24]; uniform sampler2D uHeights;
 vec3 habitat(vec2 p){return texture2D(uHeights,(p/vec2(3.17,2.445)+1.0)*0.5).rgb;}
 float ripple(vec2 p){if(uActive<.5)return 0.0;float sum=0.0;for(int i=0;i<24;i++){float age=uTime-uRipples[i].z;if(age>=0.0&&age<1.8&&uRipples[i].w>0.0){float dist=length(p-uRipples[i].xy);float band=exp(-pow((dist-age*0.8)*5.0,2.0));sum+=sin(dist*21.0-age*12.0)*band*pow(1.0-age/1.8,2.0)*uRipples[i].w;}}return clamp(sum,-1.0,1.0)*habitat(p).b*.023;}
 float surfaceY(vec2 p){return habitat(p).g+ripple(p);}
`;
function Surface({
  animate,
  onRipple,
}: {
  animate: boolean;
  onRipple?: (active: boolean) => void;
}) {
  const { invalidate } = useThree(),
    binding = useWaterBinding(),
    mesh = useRef<Mesh>(null);
  const clock = useRef(0),
    lastPulse = useRef(-10),
    slot = useRef(0),
    live = useRef(false),
    callback = useRef(onRipple);
  callback.current = onRipple;
  const assets = useMemo(() => {
    const heights = heightTexture(),
      geometry = surfaceGeometry();
    const uniforms = {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uRipples: {
        value: Array.from({ length: 24 }, () => new Vector4(0, 0, -10, 0)),
      },
      uHeights: { value: heights },
    };
    const material = new MeshPhysicalMaterial({
      color: "#c1e7db",
      roughness: 0.12,
      metalness: 0,
      transmission: 0.89,
      thickness: 0.45,
      ior: 1.33,
      attenuationColor: "#b4e1d0",
      attenuationDistance: 5,
      envMapIntensity: 0.25,
      clearcoat: 0.15,
      clearcoatRoughness: 0.16,
      side: FrontSide,
      depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        waveCode + "\nvarying vec2 vIslandXZ;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `vec3 objectNormal=normalize(vec3(surfaceY(position.xz-vec2(.018,0.0))-surfaceY(position.xz+vec2(.018,0.0)),.036,surfaceY(position.xz-vec2(0.0,.018))-surfaceY(position.xz+vec2(0.0,.018))));`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 transformed=position;vIslandXZ=position.xz;transformed.y=surfaceY(position.xz);`,
      );
      shader.fragmentShader =
        "uniform sampler2D uHeights; varying vec2 vIslandXZ;\n" +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\nvec3 h=texture2D(uHeights,(vIslandXZ/vec2(3.17,2.445)+1.0)*.5).rgb;if(h.r>h.g-.008)discard;`,
      );
    };
    material.customProgramCacheKey = () => "island-water-physical-v3";
    return { heights, geometry, uniforms, material };
  }, []);
  useEffect(() => {
    binding.mesh = mesh.current;
    binding.pulse = (x, z) => {
      if (!animate) return;
      assets.uniforms.uRipples.value[slot.current].set(
        x,
        z,
        clock.current,
        0.65,
      );
      slot.current = (slot.current + 1) % 24;
      lastPulse.current = clock.current;
      invalidate();
    };
    return () => {
      binding.mesh = null;
      binding.pulse = null;
    };
  }, [binding, assets, animate, invalidate]);
  useEffect(() => {
    if (!animate) {
      assets.uniforms.uRipples.value.forEach((r) => (r.w = 0));
      lastPulse.current = -10;
      live.current = false;
      callback.current?.(false);
      invalidate();
    }
  }, [animate, assets, invalidate]);
  useEffect(
    () => () => {
      assets.heights.dispose();
      assets.geometry.dispose();
      assets.material.dispose();
      callback.current?.(false);
    },
    [assets],
  );
  useFrame((_, delta) => {
    if (animate) clock.current += Math.min(delta, 0.05);
    assets.uniforms.uTime.value = clock.current;
    const active =
      animate && clock.current - lastPulse.current < RIPPLE_LIFETIME;
    assets.uniforms.uActive.value = active ? 1 : 0;
    if (active !== live.current) {
      live.current = active;
      callback.current?.(active);
    }
    if (active) invalidate();
  });
  return (
    <mesh
      ref={mesh}
      name="interactive-water"
      geometry={assets.geometry}
      material={assets.material}
      renderOrder={2}
    />
  );
}
export function IslandWater({
  node,
  animate,
  onRipple,
}: {
  node: IslandNode;
  animate: boolean;
  onRipple?: (active: boolean) => void;
}) {
  const side = useMemo(sideGeometry, []);
  useEffect(() => () => side.dispose(), [side]);
  return (
    <group name="island-water">
      {node >= 0.3 && (
        <>
          <mesh geometry={side} renderOrder={1} name="water-sides">
            <meshPhysicalMaterial
              color="#81c5b6"
              transparent
              opacity={0.22}
              roughness={0.18}
              metalness={0}
              clearcoat={0.7}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <Surface animate={animate} onRipple={onRipple} />
        </>
      )}
      {node >= 0.6 && (
        <group name="seabed-details">
          {[
            [-2.88, 0.8],
            [-2.54, -1.72],
            [2.87, -1.3],
            [0.72, 2.19],
          ].map(([x, z], i) => (
            <group key={i} position={[x, terrainHeight(x, z), z]}>
              <mesh
                position={[0, 0.055, 0]}
                scale={[0.15, 0.09, 0.12]}
                castShadow
              >
                <dodecahedronGeometry args={[1, 1]} />
                <meshStandardMaterial
                  color={i % 2 ? "#9db6a8" : "#c5d6c8"}
                  roughness={0.9}
                />
              </mesh>
              {[0, 1, 2].map((j) => (
                <mesh
                  key={j}
                  position={[0.1 + j * 0.027, 0.075 + j * 0.02, 0.035]}
                  rotation={[0.18 * j, 0, 0.2 - j * 0.17]}
                  scale={[0.018, 0.11 + j * 0.022, 0.012]}
                >
                  <sphereGeometry args={[1, 8, 10]} />
                  <meshStandardMaterial color="#719d86" />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}
      <MarineLife node={node} animate={animate} />
    </group>
  );
}
