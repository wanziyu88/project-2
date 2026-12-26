import {
  createContext,
  useContext,
  useMemo,
  useEffect,
  type ReactNode,
} from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

function texture(kind: "sand" | "wood") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#eeeeee";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 733;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (kind === "sand") {
    for (let i = 0; i < 17000; i++) {
      const gray = 208 + Math.floor(random() * 46);
      ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
      ctx.fillRect(random() * 256, random() * 256, 1, 1);
    }
  } else {
    for (let i = 0; i < 95; i++) {
      const y = random() * 256;
      ctx.strokeStyle = `rgba(110,100,80,${0.035 + random() * 0.095})`;
      ctx.lineWidth = 0.5 + random();
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 4) {
        const py = y + Math.sin(x * 0.025 + i) * 1.8;
        x ? ctx.lineTo(x, py) : ctx.moveTo(x, py);
      }
      ctx.stroke();
    }
  }
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(kind === "sand" ? 7 : 2, kind === "sand" ? 7 : 1);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const Materials = createContext<{
  sand: CanvasTexture;
  wood: CanvasTexture;
  caustics: boolean;
} | null>(null);
export function IslandMaterials({
  children,
  caustics,
}: {
  children: ReactNode;
  caustics: boolean;
}) {
  const maps = useMemo(
    () => ({ sand: texture("sand"), wood: texture("wood") }),
    [],
  );
  useEffect(
    () => () => {
      maps.sand.dispose();
      maps.wood.dispose();
    },
    [maps],
  );
  return (
    <Materials.Provider value={{ ...maps, caustics }}>
      {children}
    </Materials.Provider>
  );
}
export function SandMaterial({ finished }: { finished: boolean }) {
  const maps = useContext(Materials)!;
  return (
    <meshStandardMaterial
      key={String(maps.caustics)}
      vertexColors
      roughness={0.93}
      map={finished ? maps.sand : null}
      bumpMap={finished ? maps.sand : null}
      bumpScale={0.009}
      onBeforeCompile={(shader) => {
        shader.vertexShader =
          "varying vec3 vSand;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvSand=position;",
          );
        shader.fragmentShader = "varying vec3 vSand;\n" + shader.fragmentShader;
        if (maps.caustics)
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
          float wet=1.0-smoothstep(-.12,-.04,vSand.y);
          float c=sin(vSand.x*13.0+sin(vSand.z*9.0))*sin(vSand.z*11.0+cos(vSand.x*7.0));
          float caustic=pow(1.0-abs(c),24.0);
          diffuseColor.rgb*=1.0+wet*caustic*.22;
        `,
          );
      }}
    />
  );
}
export function WoodMaterial({ color }: { color: string }) {
  const maps = useContext(Materials)!;
  return (
    <meshStandardMaterial
      color={color}
      map={maps.wood}
      bumpMap={maps.wood}
      bumpScale={0.006}
      roughness={0.72}
    />
  );
}
