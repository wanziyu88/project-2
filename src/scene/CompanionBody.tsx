import { useEffect, useMemo } from "react";
import { Color, SphereGeometry, Float32BufferAttribute } from "three";
import type { Companion } from "@/types";
export function CompanionBody({
  pet,
  engineer = false,
}: {
  pet: Companion;
  engineer?: boolean;
}) {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(0.24, 24, 24),
      pos = g.attributes.position;
    const bottom = new Color(pet.color),
      top = new Color("#ffffff"),
      colors = [];
    for (let i = 0; i < pos.count; i++) {
      const c = bottom
        .clone()
        .lerp(top, Math.max(0, (pos.getY(i) + 0.24) / 0.48) * 0.55);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return g;
  }, [pet.color]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial vertexColors roughness={0.3} />
      </mesh>
      {[-0.085, 0.085].map((x) => (
        <mesh key={x} position={[x, 0.045, 0.212]}>
          <sphereGeometry args={[0.047, 16, 12]} />
          <meshBasicMaterial color="white" />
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
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, 0.2]} castShadow>
          <coneGeometry args={[0.18, 0.34, 16]} />
          <meshStandardMaterial color={pet.color} />
        </mesh>
      )}
      {!engineer &&
        pet.accessory === "ears" &&
        [-0.14, 0.14].map((x) => (
          <mesh
            key={x}
            position={[x, 0.23, 0]}
            rotation={[0, 0, -x]}
            castShadow
          >
            <coneGeometry args={[0.1, 0.22, 3]} />
            <meshStandardMaterial color={pet.color} />
          </mesh>
        ))}
      {!engineer && pet.accessory === "halo" && (
        <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.19, 0.025, 8, 32]} />
          <meshStandardMaterial
            color="#f4d28e"
            emissive="#b99840"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
    </>
  );
}
