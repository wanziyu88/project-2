import type { CabinBatch } from "./cabinGeometry";

export function CabinMeshes({
  parts,
  vertexColors = false,
}: {
  parts: CabinBatch[];
  vertexColors?: boolean;
}) {
  return (
    <>
      {parts.map((part, i) => (
        <mesh key={i} geometry={part.geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={part.color}
            roughness={0.88}
            metalness={0}
            vertexColors={vertexColors || part.geometry.hasAttribute("color")}
            flatShading
            emissive={part.glow ? part.color : "#000000"}
            emissiveIntensity={part.glow ? 0.32 : 0}
          />
        </mesh>
      ))}
    </>
  );
}
