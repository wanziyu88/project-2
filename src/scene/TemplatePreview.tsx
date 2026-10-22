import { Canvas } from "@react-three/fiber";
import type { SceneTemplate } from "@/types";
import { TreehouseScene } from "./TreehouseScene";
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
          camera.lookAt(0, template === "dollhouse" ? 1.9 : 0.5, 0)
        }
        frameloop="demand"
        dpr={[1, 1.3]}
        fallback={<span>可在支持 3D 的浏览器中预览</span>}
      >
        {template === "pond" ? (
          <IslandLighting />
        ) : (
          <>
            <ambientLight intensity={2} />
            <directionalLight position={[4, 8, 5]} intensity={2} />
          </>
        )}
        {template === "treehouse" ? (
          <TreehouseScene stage={7} colors={{}} members={[]} tasks={[]} />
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
