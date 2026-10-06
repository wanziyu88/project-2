import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { PerspectiveCamera } from "three";
import { preservedFov } from "./cameraScale";
import type { Workspace, Project, Task } from "@/types";
import { TreehouseScene } from "./TreehouseScene";
import { DollhouseScene } from "./DollhouseScene";
import { PondScene } from "./PondScene";
import { SceneResidents } from "./SceneResidents";
import { sceneConfig } from "./sceneConfig";
class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="world-fallback">
        3D 暂时不可用，任务与成果仍可从边缘入口打开。
        <button onClick={() => location.reload()}>重新加载</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
// Preserve the original 35° camera's pixel scale at its former 315px canvas height.
// The canvas fills the window; the miniature does not grow with that window.
function FixedVisualSize() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = preservedFov(size.width, size.height);
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);
  return null;
}
export default function WorldCanvas({
  project,
  data,
  tasks,
  reset,
  onSelect,
}: {
  project: Project;
  data: Workspace;
  tasks: Task[];
  reset: number;
  onSelect: (id: string) => void;
}) {
  const [stage, setStage] = useState(project.sceneStage);
  const [building, setBuilding] = useState(false);
  const [celebrating, setCelebrating] = useState<string | null>(null);
  const previousActivity = useRef(data.activities[0]?.id);
  useEffect(() => {
    if (stage >= project.sceneStage) return;
    setBuilding(true);
    const t = setTimeout(
      () => setStage((s) => s + 1),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450,
    );
    return () => clearTimeout(t);
  }, [project.sceneStage, stage]);
  useEffect(() => {
    if (stage === project.sceneStage) {
      const t = setTimeout(() => setBuilding(false), 1000);
      return () => clearTimeout(t);
    }
  }, [stage, project.sceneStage]);
  useEffect(() => {
    const a = data.activities[0];
    if (
      a?.id !== previousActivity.current &&
      a?.projectId === project.id &&
      /提交成果|一起解锁/.test(a.text)
    ) {
      setCelebrating(a.memberId);
      const t = setTimeout(() => setCelebrating(null), 3000);
      previousActivity.current = a.id;
      return () => clearTimeout(t);
    }
    setCelebrating(null);
    previousActivity.current = a?.id;
  }, [data.activities[0]?.id, project.id]);
  const template = project.sceneTemplate || "treehouse";
  return (
    <div className="world-canvas" data-template={template} data-stage={stage}>
      <Boundary>
        <Canvas
          key={reset}
          shadows
          camera={{ position: [7.5, 5.5, 8.5], fov: 35 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          fallback={
            <div className="world-fallback">
              当前浏览器不支持 3D。任务与成果仍可正常使用。
            </div>
          }
        >
          <FixedVisualSize />
          <ambientLight intensity={1.8} />
          <directionalLight
            position={[3, 8, 5]}
            intensity={2.6}
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight
            position={[-5, 4, -2]}
            intensity={0.8}
            color="#cfefe9"
          />
          {template === "treehouse" ? (
            <TreehouseScene
              stage={stage}
              colors={project.colors}
              members={[]}
              tasks={[]}
            />
          ) : template === "dollhouse" ? (
            <DollhouseScene stage={stage} colors={project.colors} />
          ) : (
            <PondScene stage={stage} colors={project.colors} />
          )}
          <SceneResidents
            data={data}
            tasks={tasks}
            onSelect={onSelect}
            building={building}
            celebrating={celebrating}
          />
          <ContactShadows
            position={[0, -0.91, 0]}
            opacity={0.25}
            scale={12}
            blur={2.8}
            far={5}
          />
          <OrbitControls
            makeDefault
            target={[0, 0.85, 0]}
            enablePan={false}
            minDistance={7}
            maxDistance={17}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2.2}
          />
        </Canvas>
      </Boundary>
      {building && (
        <div className="build-notice" role="status">
          一起建设中 · {sceneConfig[template].stages[stage]}
        </div>
      )}
    </div>
  );
}
