import { Canvas } from "@react-three/fiber";
import type { SceneTemplate } from "@/types";
import { CabinScene } from "./cabin/CabinScene";
import { FULL_CABIN } from "./cabin/cabinState";
import { CABIN_WORLD_SCALE, CABIN_WORLD_Y } from "./cabin/cabinIntegration";
import { CabinLighting } from "./cabin/CabinLighting";
import { BoxHouseScene } from "./boxhouse/BoxHouseScene";
import { allModules as allBoxModules } from "./boxhouse/boxHouseConfig";
import { IslandScene } from "./island/IslandScene";
import { IslandLighting } from "./island/IslandLighting";
import { allModules } from "./island/islandConfig";
export default function TemplatePreview({
  template,
}: {
  template: SceneTemplate;
}) {
  return (
    <div className="template-preview" aria-label="所选场景完工预览">
      <Canvas
        camera={{ position: [8, 6, 9], fov: 35 }}
        onCreated={({ camera }) =>
          camera.lookAt(
            0,
            template === "treehouse"
              ? 1.45
              : template === "dollhouse"
                ? 1.9
                : 0.5,
            0,
          )
        }
        frameloop="demand"
        dpr={[1, 1.3]}
        fallback={<span>可在支持 3D 的浏览器中预览</span>}
      >
        {template === "treehouse" ? (
          <CabinLighting />
        ) : template === "pond" ? (
          <IslandLighting />
        ) : (
          <>
            <ambientLight intensity={2} />
            <directionalLight position={[4, 8, 5]} intensity={2} />
          </>
        )}
        {template === "treehouse" ? (
          <group scale={CABIN_WORLD_SCALE} position={[0, CABIN_WORLD_Y, 0]}>
            <CabinScene progress={FULL_CABIN} motionEnabled={false} />
          </group>
        ) : template === "dollhouse" ? (
          <BoxHouseScene
            progress={allBoxModules(1)}
            open={true}
            onOpenChange={() => {}}
            motionEnabled={false}
            paused
          />
        ) : (
          <IslandScene progress={allModules(1)} animate={false} />
        )}
      </Canvas>
      <span>完工预览 · 项目从初始阶段开始</span>
    </div>
  );
}
