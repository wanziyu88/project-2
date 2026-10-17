import { useMemo, useRef } from "react";
import { Cloud, Clouds } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Group, MeshBasicMaterial } from "three";
import { cloudPosition } from "./habitat";
class CloudMaterial extends MeshBasicMaterial {
  constructor() {
    super({ toneMapped: false });
  }
}

function cloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!,
    image = ctx.createImageData(128, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const u = (x - 64) / 64,
        v = (y - 64) / 64,
        r = Math.hypot(u, v);
      const noise =
        0.88 +
        0.1 * Math.sin(x * 0.23 + Math.sin(y * 0.13) * 2) +
        0.04 * Math.sin(x * 0.79 - y * 0.52);
      const alpha = Math.pow(Math.max(0, 1 - r), 1.6) * noise;
      const k = (y * 128 + x) * 4;
      image.data[k] = 250;
      image.data[k + 1] = 255;
      image.data[k + 2] = 252;
      image.data[k + 3] = Math.round(alpha * 255);
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
export function CloudLayer({
  animate,
  lush,
}: {
  animate: boolean;
  lush: boolean;
}) {
  const a = useRef<Group>(null),
    b = useRef<Group>(null),
    time = useRef(0);
  const texture = useMemo(cloudTexture, []);
  useFrame((_, delta) => {
    if (animate) time.current += Math.min(delta, 0.05);
    [a, b].forEach((r, i) =>
      r.current?.position.set(...cloudPosition(i, time.current)),
    );
  });
  return (
    <Clouds
      material={CloudMaterial}
      texture={texture}
      limit={48}
      name="island-clouds"
    >
      {[a, b].map((ref, i) => (
        <group ref={ref} key={i} position={cloudPosition(i, 0)}>
          <Cloud
            seed={22 + i * 18}
            bounds={[0.52, 0.095, 0.17]}
            segments={lush ? 20 : 14}
            volume={0.9}
            smallestVolume={0.08}
            growth={0}
            speed={0}
            opacity={0.85}
            fade={0}
            color="#ffffff"
            concentrate="inside"
          />
        </group>
      ))}
    </Clouds>
  );
}
