import { useEffect, useMemo, type Ref } from "react";
import {
  BackSide,
  SphereGeometry,
  type Group,
} from "three";
import type { Companion } from "@/types";
export function CompanionBody({
  pet,
  jelly = false,
  eyeRig,
}: {
  pet: Companion;
  jelly?: boolean;
  eyeRig?: Ref<Group>;
}) {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(0.24, 40, 24);
    const positions = g.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        y = positions.getY(i),
        z = positions.getZ(i);
      const angle = Math.atan2(y, x);
      const radius = Math.hypot(x, y);
      const polygon = (sides: number) => {
        const sector = (2 * Math.PI) / sides;
        const a = ((angle - Math.PI / 2 + Math.PI * 4) % sector) - sector / 2;
        return 0.28 + (0.72 * Math.cos(sector / 2)) / Math.cos(a);
      };
      let sx = 1,
        sy = 1,
        depth = 0.82,
        xShift = 0;
      switch (pet.shape) {
        case "jelly":
          sx = 1.12 - .1 * y / .24;
          sy = .94 + .05 * Math.sin(angle * 3 + .4);
          xShift = .028 * y / .24;
          break;
        case "pebble":
          sx = 1.08 + (0.08 * y) / 0.24;
          sy = 0.86;
          depth = 0.78;
          break;
        case "square":
          sx = sy = Math.pow(
            Math.abs(Math.cos(angle)) ** 4 + Math.abs(Math.sin(angle)) ** 4,
            -0.25,
          );
          depth = 0.74;
          break;
        case "capsule":
          sx = .8;
          sy = depth = .92;
          xShift = 0.11 * Math.tanh((14 * x) / 0.24);
          break;
        case "hexagon":
          sx = polygon(6) * 1.05;
          sy = polygon(6);
          depth = 0.72;
          break;
        case "cloud":
          sx = sy = 1.04 + (0.07 * Math.cos(5 * angle + 0.45) * radius) / 0.24;
          depth = 0.78;
          break;
        case "drop":
          sx = 0.92 - (0.4 * y) / 0.24;
          sy = 1.12;
          depth = 0.76;
          break;
      }
      positions.setXYZ(i, x * sx + xShift, y * sy, z * depth);
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    return g;
  }, [pet.shape]);
  const [bottom, top] = [
    geometry.boundingBox!.min.y,
    geometry.boundingBox!.max.y,
  ];
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={[0, -bottom - 0.24, 0]}>
      {jelly && <mesh geometry={geometry} scale={[1.045, 1.06, 1.025]}>
        <shaderMaterial side={BackSide} transparent depthWrite={false}
          vertexShader={`varying vec3 vNormal; varying vec3 vView;
            void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
              vNormal = normalize(normalMatrix * normal); vView = -p.xyz;
              gl_Position = projectionMatrix * p; }`}
          fragmentShader={`varying vec3 vNormal; varying vec3 vView;
            void main() { float facing = abs(dot(normalize(vNormal), normalize(vView)));
              if (facing > 0.32) discard;
              gl_FragColor = vec4(1.0, 1.0, 1.0, 0.85 * (1.0 - smoothstep(0.12, 0.32, facing))); }`}
        />
      </mesh>}
      <mesh geometry={geometry} castShadow={!jelly}>
        <meshPhysicalMaterial color={pet.color} emissive={pet.color} emissiveIntensity={.12}
          metalness={0} roughness={.9} transmission={.3} thickness={.18}
          ior={1.22} specularIntensity={0} clearcoat={0}
          attenuationColor={pet.color} attenuationDistance={1.8} />
      </mesh>
      <group ref={eyeRig}>
      {[-0.085, 0.085].map((x) => (
        <mesh
          key={x}
          position={[
            x * 0.86 + (jelly ? .045 : 0),
            Math.min(0.045, top * 0.24),
            geometry.boundingBox!.max.z + .008,
          ]}
          scale={[0.78, 1.1, 0.4]}
        >
          <sphereGeometry args={[0.047, 16, 12]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
      </group>
    </group>
  );
}
