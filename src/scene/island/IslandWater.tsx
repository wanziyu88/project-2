import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshPhysicalMaterial,
  Vector4,
  Vector2,
  DataTexture,
  FloatType,
  RGBAFormat,
  RedFormat,
  LinearFilter,
  FrontSide,
} from "three";
import {
  HALF_X,
  HALF_Z,
  terrainHeight,
  waterHeight,
  waterMask,
  RIPPLE_LIFETIME,
  MAX_RIPPLE_DISPLACEMENT,
  SEABED_DECORATIONS,
  WATER_LEVEL,
  WATER_EDGE_GAIN,
  WATER_SEGMENTS,
  WATER_OPTICS,
  SHORE_MOTION_START,
  SHORE_MOTION_END,
  WATER_CONTACT_GAP,
} from "./habitat";
import type { IslandNode } from "./islandConfig";
import { MarineLife } from "./MarineLife";
import { WaterDye } from "./WaterDye";
import { useWaterBinding } from "./IslandInteraction";
import {
  RIPPLE_CAPACITY,
  RIPPLE_SPEED,
  RIPPLE_WIDTH,
  animatedWaterHeight,
  type WaterEvent,
} from "./waterDynamics";
import { waterSideGeometry } from "./waterGeometry";
import { surfaceRaycast } from "./waterPicking";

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
export function surfaceGeometry() {
  const geometry = new BufferGeometry();
  const vertices = [0, waterHeight(0, 0), 0];
  const coordinates = [0.5, 0.5];
  const indices: number[] = [];
  const rings = 72,
    segments = WATER_SEGMENTS;
  for (let ring = 1; ring <= rings; ring++) {
    for (let segment = 0; segment < segments; segment++) {
      const angle = (segment / segments) * Math.PI * 2;
      const positionX = ((HALF_X * ring) / rings) * Math.cos(angle);
      const positionZ = ((HALF_Z * ring) / rings) * Math.sin(angle);
      vertices.push(positionX, waterHeight(positionX, positionZ), positionZ);
      coordinates.push(
        (positionX / HALF_X + 1) / 2,
        (positionZ / HALF_Z + 1) / 2,
      );
      const current = 1 + (ring - 1) * segments + segment;
      const next = 1 + (ring - 1) * segments + ((segment + 1) % segments);
      if (ring === 1) indices.push(0, next, current);
      else {
        const inner = current - segments,
          nextInner = next - segments;
        indices.push(inner, next, current, inner, nextInner, next);
      }
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(coordinates, 2));
  geometry.setAttribute(
    "waterAnchor",
    new Float32BufferAttribute(
      vertices.filter((_, index) => index % 3 !== 1),
      2,
    ),
  );
  geometry.setAttribute(
    "waterProfile",
    new Float32BufferAttribute(
      vertices.flatMap((_, index) => (index % 3 === 0 ? [1, 0] : [])),
      2,
    ),
  );
  geometry.setAttribute(
    "waterSide",
    new Float32BufferAttribute(new Float32Array(vertices.length / 3), 1),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const waveCode = `
 uniform float uTime;
 uniform float uActive;
 uniform vec2 uBounds;
 uniform vec4 uStrokes[${RIPPLE_CAPACITY}];
 uniform vec2 uEvents[${RIPPLE_CAPACITY}];
 uniform sampler2D uHeights;
 vec3 habitat(vec2 point){
   vec3 data=texture2D(uHeights,(point/uBounds+1.0)*0.5).rgb;
   float radius=length(point/uBounds);
   data.b=smoothstep(${SHORE_MOTION_START.toFixed(3)},${SHORE_MOTION_END.toFixed(3)},${WATER_LEVEL.toFixed(3)}-data.r)*(1.0-${(1 - WATER_EDGE_GAIN).toFixed(2)}*smoothstep(0.78,0.95,radius));
   if(radius>=0.999999)data.g=${WATER_LEVEL.toFixed(3)};
   return data;
 }
 vec3 rippleSample(vec2 point){
   if(uActive<0.5)return vec3(0.0);
   vec3 accumulated=vec3(0.0);
   for(int index=0;index<${RIPPLE_CAPACITY};index++){
     float age=uTime-uEvents[index].x;
     float strength=uEvents[index].y;
     if(age>=0.0&&age<${RIPPLE_LIFETIME.toFixed(1)}&&strength>0.0){
       vec2 segment=uStrokes[index].zw-uStrokes[index].xy;
       float along=clamp(dot(point-uStrokes[index].xy,segment)/max(dot(segment,segment),0.000001),0.0,1.0);
       vec2 difference=point-(uStrokes[index].xy+along*segment);
       float distanceToStroke=length(difference);
       float offset=distanceToStroke-age*${RIPPLE_SPEED.toFixed(1)};
       float width=${RIPPLE_WIDTH.toFixed(2)}+age*0.045;
       float band=exp(-offset*offset/(width*width));
       float envelope=pow(1.0-smoothstep(0.0,${RIPPLE_LIFETIME.toFixed(1)},age),1.5)*smoothstep(0.0,0.10,age)*strength;
       float carrier=cos(offset*9.5);
       float height=carrier*band*envelope;
       float slope=(-9.5*sin(offset*9.5)-2.0*offset*carrier/(width*width))*band*envelope;
       accumulated+=vec3(height,slope*difference/max(distanceToStroke,0.0001));
     }
   }
   float compression=1.0+abs(accumulated.x);
   return vec3(accumulated.x/compression,accumulated.yz/(compression*compression))*${MAX_RIPPLE_DISPLACEMENT.toFixed(3)};
 }
 varying vec2 vWaveShift;
 vec3 surfaceSample(vec2 point){
   vec3 center=habitat(point);
   vec3 left=habitat(point-vec2(0.018,0.0)),right=habitat(point+vec2(0.018,0.0));
   vec3 back=habitat(point-vec2(0.0,0.018)),front=habitat(point+vec2(0.0,0.018));
   vec3 wave=rippleSample(point);
   vWaveShift=wave.yz*center.b*.19;
   vec2 baseSlope=vec2(right.g-left.g,front.g-back.g)/0.036;
   vec2 maskSlope=vec2(right.b-left.b,front.b-back.b)/0.036;
   return vec3(center.g+wave.x*center.b,baseSlope+wave.yz*center.b+wave.x*maskSlope);
 }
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
  const events = useRef<WaterEvent[]>([]);
  callback.current = onRipple;
  const assets = useMemo(() => {
    const heights = heightTexture(),
      geometry = surfaceGeometry(),
      sides = waterSideGeometry();
    const dye = new WaterDye();
    const concentration = new DataTexture(
      dye.pixels,
      dye.width,
      dye.height,
      RedFormat,
    );
    concentration.minFilter = concentration.magFilter = LinearFilter;
    concentration.needsUpdate = true;
    const uniforms = {
      uTime: { value: 0 },
      uDye: { value: concentration },
      uActive: { value: 0 },
      uBounds: { value: new Vector2(HALF_X, HALF_Z) },
      uStrokes: {
        value: Array.from({ length: RIPPLE_CAPACITY }, () => new Vector4()),
      },
      uEvents: {
        value: Array.from(
          { length: RIPPLE_CAPACITY },
          () => new Vector2(-10, 0),
        ),
      },
      uHeights: { value: heights },
    };
    const material = new MeshPhysicalMaterial({
      ...WATER_OPTICS,
      roughness: 0.065,
      transmission: 0.98,
      attenuationColor: "#ffffff",
      thickness: 0.32,
      metalness: 0,
      envMapIntensity: 0.16,
      clearcoat: 0.04,
      clearcoatRoughness: 0.16,
      side: FrontSide,
      depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        waveCode +
        "\nattribute vec2 waterAnchor; attribute vec2 waterProfile; attribute float waterSide; varying vec2 vIslandXZ; varying float vWaterSide; varying float vWaterHeight;\n" +
        shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `vec3 waterData=surfaceSample(waterAnchor);
         vec3 topNormal=normalize(vec3(-waterData.y,1.0,-waterData.z));
         vec3 objectNormal=topNormal;
         if(waterSide>0.5){
           float offset=waterData.x-(${WATER_LEVEL.toFixed(3)});
           vec2 radial=normalize(waterAnchor/uBounds);
           vec2 tangent=vec2(-uBounds.x*radial.y,uBounds.y*radial.x);
           float scale=length(position.xz/uBounds);
           vec3 around=vec3(tangent.x*scale,dot(waterData.yz,tangent)*waterProfile.x,tangent.y*scale);
           float radialSlope=-normal.y/dot(normal.xz,radial*uBounds);
           vec3 vertical=vec3(radialSlope*radial.x*uBounds.x,1.0+offset*waterProfile.y,radialSlope*radial.y*uBounds.y);
           objectNormal=normalize(cross(vertical,around));
         }`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 transformed=position;vIslandXZ=position.xz;vWaterSide=waterSide;vWaterHeight=waterData.x;
         transformed.y=waterSide>0.5?position.y+(waterData.x-(${WATER_LEVEL.toFixed(3)}))*waterProfile.x:waterData.x;`,
      );
      shader.fragmentShader =
        "uniform sampler2D uDye; uniform sampler2D uHeights; uniform vec2 uBounds; uniform float uTime; uniform float uActive; varying vec2 vWaveShift; varying vec2 vIslandXZ; varying float vWaterSide; varying float vWaterHeight;\n" +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\nvec3 habitatData=texture2D(uHeights,(vIslandXZ/uBounds+1.0)*.5).rgb;if(vWaterSide<0.5&&(length(vIslandXZ/uBounds)>1.00001||habitatData.r>vWaterHeight-${WATER_CONTACT_GAP.toFixed(3)}))discard;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float shoreDepth=max(0.,vWaterHeight-habitatData.r);
         vec2 dyeUV=.5+.5*(vIslandXZ+vWaveShift)/uBounds;
         float tint=texture2D(uDye,dyeUV).r*(1.-vWaterSide);
         // Beer-Lambert absorption along the submerged light path, no emitted light.
         float pathLength=min(1.25,shoreDepth*1.65);
         // Let more green than blue through for a shallow lagoon hue.
         vec3 absorption=exp(-vec3(1.38,.24,.57)*tint*pathLength);
         diffuseColor.rgb=absorption;
         float motion=smoothstep(0.002,0.022,abs(vWaterHeight-habitatData.g))*uActive;
         float shoreBand=(1.0-smoothstep(0.008,0.045,shoreDepth))*motion*(1.0-vWaterSide);
         // Small surface droplets travel with the water; no extra transparent shell.
         vec2 grainUV=(vIslandXZ+vec2(sin(uTime*1.8),cos(uTime*1.4))*0.012)*12.0;
         vec2 cell=floor(grainUV);
         float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
         float dotDistance=length(fract(grainUV)-vec2(0.3+seed*0.4,0.5));
         float grain=1.0-smoothstep(0.065,0.12,dotDistance);
         float pulse=pow(max(0.0,sin(uTime*4.0+seed*6.283)),2.0);
         float foam=shoreBand*(0.10+grain*pulse*0.45*step(0.42,seed));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.96,0.92),foam);`,
      );
      // The far edge refracts the transparent canvas. Keep its highlights
      // premultiplied so they do not turn into an opaque white band over CSS.
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <colorspace_fragment>",
        `#include <colorspace_fragment>
         float empty = 1. - smoothstep(.76, .98, gl_FragColor.a);
         float rimAlpha = .22 + .56 * tint;
         vec3 rim = vec3(.78,.81,.81) * pow(absorption,vec3(.4545));
         gl_FragColor = mix(gl_FragColor,vec4(rim * rimAlpha,rimAlpha),empty);`,
      );
    };
    material.customProgramCacheKey = () => "island-water-lagoon-v9";
    return { heights, geometry, sides, uniforms, material, dye, concentration };
  }, []);
  useEffect(() => {
    binding.mesh = mesh.current;
    if (mesh.current)
      mesh.current.raycast = surfaceRaycast((positionX, positionZ) =>
        animatedWaterHeight(
          positionX,
          positionZ,
          clock.current,
          events.current,
        ),
      );
    binding.pulse = (stroke) => {
      if (!animate) return;
      assets.dye.stir(stroke);
      events.current[slot.current] = { ...stroke, time: clock.current };
      assets.uniforms.uStrokes.value[slot.current].set(
        ...stroke.start,
        ...stroke.end,
      );
      assets.uniforms.uEvents.value[slot.current].set(
        clock.current,
        stroke.strength,
      );
      slot.current = (slot.current + 1) % RIPPLE_CAPACITY;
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
      assets.uniforms.uEvents.value.forEach((event) => (event.y = 0));
      assets.dye.reset();
      assets.concentration.needsUpdate = true;
      events.current = [];
      slot.current = 0;
      lastPulse.current = -10;
      live.current = false;
      callback.current?.(false);
      invalidate();
    }
  }, [animate, assets, invalidate]);
  useEffect(
    () => () => {
      assets.concentration.dispose();
      assets.heights.dispose();
      assets.geometry.dispose();
      assets.sides.dispose();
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
    const mixing = animate && assets.dye.step(Math.min(delta, 0.05));
    if (mixing) assets.concentration.needsUpdate = true;
    if (active || mixing) invalidate();
  });
  return (
    <group>
      <mesh
        name="water-volume"
        geometry={assets.sides}
        material={assets.material}
        renderOrder={2}
      />
      <mesh
        ref={mesh}
        name="interactive-water"
        geometry={assets.geometry}
        material={assets.material}
        renderOrder={2}
      />
    </group>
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
  return (
    <group name="island-water">
      {node >= 0.3 && <Surface animate={animate} onRipple={onRipple} />}
      {node >= 0.6 && (
        <group name="seabed-details">
          {SEABED_DECORATIONS.map(([x, z], i) => (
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
