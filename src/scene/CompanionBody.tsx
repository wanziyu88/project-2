import { useEffect, useMemo } from "react";
import {
  Color,
  BackSide, Float32BufferAttribute,
  SphereGeometry,
  DataTexture,
  RedFormat,
  NearestFilter,
} from "three";
import type { Companion } from "@/types";
export function CompanionBody({
  pet,
  engineer = false,
  jelly = false,
}: {
  pet: Companion;
  engineer?: boolean;
  jelly?: boolean;
}) {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(0.24, 40, 24);
    const positions = g.attributes.position;
    const colors: number[] = [];
    const tint = new Color(pet.color);
    const cool = new Color("#a9ddd1");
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
          sx = 1.2 - .1 * y / .24;
          sy = .76 + .07 * Math.sin(angle * 3 + .4);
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
          sx = sy = depth = 0.7;
          xShift = 0.156 * Math.tanh((14 * x) / 0.24);
          break;
        case "triangle":
          sx = polygon(3) * 1.15;
          sy = polygon(3) * 1.1;
          depth = 0.72;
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
      positions.setXYZ(i, x * sx + xShift, y * sy, z * depth * (jelly ? .38 : 1));
      const shade = tint.clone().lerp(cool, .62 * Math.pow(Math.max(0, -y / .24), 1.4));
      colors.push(shade.r, shade.g, shade.b);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    g.computeBoundingBox();
    return g;
  }, [pet.shape, pet.color, jelly]);
  const [bottom, top] = [
    geometry.boundingBox!.min.y,
    geometry.boundingBox!.max.y,
  ];
  const gradient = useMemo(() => {
    const texture = new DataTexture(
      new Uint8Array([209, 235, 255]),
      3,
      1,
      RedFormat,
    );
    texture.minFilter = texture.magFilter = NearestFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => gradient.dispose(), [gradient]);
  const lightEyes = new Color(pet.color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.72;
  return (
    <group position={[0, -bottom - 0.24, 0]}>
      {jelly && <mesh geometry={geometry} scale={[1.045, 1.06, 1.025]}>
        <meshBasicMaterial color="#ffffff" side={BackSide} />
      </mesh>}
      <mesh geometry={geometry} castShadow={!jelly}>
        {jelly ? <meshBasicMaterial vertexColors transparent opacity={.88} /> :
          <meshToonMaterial color={pet.color} gradientMap={gradient} />}
      </mesh>
      {[-0.085, 0.085].map((x) => (
        <mesh
          key={x}
          position={[
            x * 0.86 + (jelly ? .045 : 0),
            Math.min(0.045, top * 0.24),
            jelly ? .083 : pet.shape === "round" || !pet.shape ? 0.185 : 0.167,
          ]}
          scale={[0.78, 1.1, 0.4]}
        >
          <sphereGeometry args={[0.047, 16, 12]} />
          <meshBasicMaterial color="white" />
          {lightEyes && (
            <mesh position={[0, 0, -0.012]} scale={1.1}>
              <sphereGeometry args={[0.047, 16, 12]} />
              <meshBasicMaterial color="#81958c" />
            </mesh>
          )}
        </mesh>
      ))}
      {engineer && (
        <group position={[0, 0.19, 0]}>
          <mesh castShadow>
            <sphereGeometry
              args={[0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial color="#edc789" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.035]} scale={[1, 1, 1.12]} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 0.04, 28]} />
            <meshStandardMaterial color="#e1b875" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.245, 0.014, 6, 24, Math.PI]} />
            <meshStandardMaterial color="#fae5b3" />
          </mesh>
        </group>
      )}
      {!engineer && pet.accessory === "hat" && (
        <mesh position={[0, top + 0.09, 0]} rotation={[0, 0, 0.2]} castShadow>
          <coneGeometry args={[0.18, 0.34, 16]} />
          <meshStandardMaterial color={pet.color} />
        </mesh>
      )}
      {!engineer &&
        pet.accessory === "ears" &&
        [-0.14, 0.14].map((x) => (
          <mesh
            key={x}
            position={[x, top - 0.01, 0]}
            rotation={[0, 0, -x]}
            castShadow
          >
            <coneGeometry args={[0.1, 0.22, 3]} />
            <meshStandardMaterial color={pet.color} />
          </mesh>
        ))}
      {!engineer && pet.accessory === "halo" && (
        <mesh position={[0, top + 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.19, 0.025, 8, 32]} />
          <meshStandardMaterial
            color="#f4d28e"
            emissive="#b99840"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
    </group>
  );
}
