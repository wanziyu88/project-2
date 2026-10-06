import { Canvas } from "@react-three/fiber";
import type { SceneTemplate } from "@/types";
import { TreehouseScene } from "./TreehouseScene";
import { DollhouseScene } from "./DollhouseScene";
import { PondScene } from "./PondScene";
export default function TemplatePreview({
  template,
}: {
  template: SceneTemplate;
}) {
  return (
    <div className="template-preview" aria-label="所选场景完工预览">
      <Canvas
        camera={{ position: [8, 6, 9], fov: 35 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.5, 0)}
        frameloop="demand"
        dpr={[1, 1.3]}
        fallback={<span>可在支持 3D 的浏览器中预览</span>}
      >
        <ambientLight intensity={2} />
        <directionalLight position={[4, 8, 5]} intensity={2} />
        {template === "treehouse" ? (
          <TreehouseScene stage={7} colors={{}} members={[]} tasks={[]} />
        ) : template === "dollhouse" ? (
          <DollhouseScene stage={6} colors={{}} />
        ) : (
          <PondScene stage={6} colors={{}} />
        )}
      </Canvas>
      <span>完工预览 · 项目从初始阶段开始</span>
    </div>
  );
}
