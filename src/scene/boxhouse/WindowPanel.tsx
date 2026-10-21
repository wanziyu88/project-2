import { useEffect, useMemo } from "react";
import { DoubleSide, ExtrudeGeometry, Path, Shape } from "three";

// Both skins share an actual aperture; no painted rectangle remains behind the glass.
export function WindowPanel({
  width,
  depth,
  bottom,
  thickness,
  color,
}: {
  width: number;
  depth: number;
  bottom: number;
  thickness: number;
  color: string;
}) {
  const geometry = useMemo(() => {
    const s = new Shape();
    s.moveTo(-width / 2, -depth / 2);
    s.lineTo(width / 2, -depth / 2);
    s.lineTo(width / 2, depth / 2);
    s.lineTo(-width / 2, depth / 2);
    s.closePath();
    const h = new Path();
    // Shape Y becomes negative world Z after the extrusion is turned horizontal.
    h.moveTo(-1.35, -1.36);
    h.lineTo(-1.35, 1);
    h.lineTo(1.11, 1);
    h.lineTo(1.11, -1.36);
    h.closePath();
    s.holes.push(h);
    const g = new ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [width, depth, thickness]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      position={[0, bottom, 0]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
  );
}
export function WindowGlass() {
  return (
    <mesh name="boxhouse-clear-window" position={[-0.12, 0.235, 0.18]}>
      <boxGeometry args={[2.49, 0.012, 2.4]} />
      <meshPhysicalMaterial
        color="#f3fffc"
        transparent
        opacity={0.14}
        roughness={0.15}
        metalness={0}
        ior={1.45}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
