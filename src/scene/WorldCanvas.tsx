import { BoxHouseLighting } from "./boxhouse/BoxHouseLighting";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { PerspectiveCamera } from "three";
import { preservedFov } from "./cameraScale";
import type { Workspace, Project, Task } from "@/types";
import { CabinScene } from "./cabin/CabinScene";
import { CabinLighting } from "./cabin/CabinLighting";
import { CabinDragInput } from "./cabin/CabinDragInput";
import { CABIN_WORLD_SCALE, CABIN_WORLD_Y } from "./cabin/cabinIntegration";
import type { CabinDrag } from "./cabin/treeMotion";
import { BoxHouseScene } from "./boxhouse/BoxHouseScene";
import { IslandScene } from "./island/IslandScene";
import { IslandInteraction } from "./island/IslandInteraction";
import { IslandLighting } from "./island/IslandLighting";
import { useSceneMotion } from "./useSceneMotion";
import { SceneResidents } from "./SceneResidents";
import { sceneConfig } from "./sceneConfig";
import { CityScene } from "./CityScene";
import { cityStages, CURRENT_USER_ID } from "@/utils/personalProgress";
import {
  sceneModuleProgress,
  sceneTaskProgress,
} from "@/utils/sceneTaskProgress";
import { ModuleSilhouettes } from "./ModuleSilhouettes";
import { FULL_CABIN } from "./cabin/cabinState";
import { allModules as boxModules } from "./boxhouse/boxHouseConfig";
import { allModules as islandModules } from "./island/islandConfig";

class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="world-fallback">
        Couldn't load the scene. Tasks and deliverables are still available from
        the toolbar.
        <button onClick={() => location.reload()}>Reload</button>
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
  chatTarget,
  personal = false,
}: {
  project?: Project;
  data: Workspace;
  tasks: Task[];
  reset: number;
  onSelect: (id: string) => void;
  chatTarget?: string;
  personal?: boolean;
}) {
  const savedStage = personal
    ? data.personalScenes?.[CURRENT_USER_ID]?.stage || 0
    : project?.sceneStage || 0;
  const [stage, setStage] = useState(savedStage);
  const [boxOpen, setBoxOpen] = useState(true);
  const [boxBusy, setBoxBusy] = useState(false);
  const [building, setBuilding] = useState(false);
  const [working, setWorking] = useState(false);
  const [celebrating, setCelebrating] = useState<string | null>(null);
  const previousActivity = useRef(data.activities[0]?.id);
  const serial = data.personalScenes?.[CURRENT_USER_ID]?.completionSerial || 0;
  const previousCompletion = useRef(serial);
  useEffect(() => {
    if (!personal || serial === previousCompletion.current) return;
    previousCompletion.current = serial;
    setWorking(true);
    if (savedStage === 7) setCelebrating(CURRENT_USER_ID);
    const t = setTimeout(() => {
      setWorking(false);
      setCelebrating(null);
    }, 2600);
    return () => clearTimeout(t);
  }, [serial, personal]);
  useEffect(() => {
    if (stage >= savedStage) return;
    setBuilding(true);
    const t = setTimeout(
      () => setStage((s) => s + 1),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450,
    );
    return () => clearTimeout(t);
  }, [savedStage, stage]);
  useEffect(() => {
    if (stage === savedStage) {
      const t = setTimeout(() => setBuilding(false), 1000);
      return () => clearTimeout(t);
    }
  }, [stage, savedStage]);
  useEffect(() => {
    if (personal) return;
    const a = data.activities[0];
    if (
      a?.id !== previousActivity.current &&
      a?.projectId === project?.id &&
      /Submitted and completed|Marked complete|Stage unlocked/.test(a.text)
    ) {
      setCelebrating(a.memberId);
      const t = setTimeout(() => setCelebrating(null), 3000);
      previousActivity.current = a.id;
      return () => clearTimeout(t);
    }
    setCelebrating(null);
    previousActivity.current = a?.id;
  }, [data.activities[0]?.id, project?.id, personal]);
  const template = project?.sceneTemplate || "treehouse";
  const island = !personal && template === "pond";
  const boxHouse = !personal && template === "dollhouse";
  const cabin = !personal && template === "treehouse";
  const cabinDrag = useRef<CabinDrag>({ x: 0, z: 0 });
  const animate = useSceneMotion();
  const progress = sceneModuleProgress(project, tasks);
  const waterStarted = (progress.water ?? 0) > 0;
  const pending =
    !personal &&
    (Object.keys(progress).length === 0 ||
      Object.values(progress).some((value) => value !== 1));
  return (
    <div
      className="world-canvas"
      data-template={personal ? "city" : template}
      data-stage={stage}
      data-scene-progress={
        !personal ? sceneTaskProgress(tasks).percent : undefined
      }
      data-boxhouse-progress={boxHouse ? JSON.stringify(progress) : undefined}
      data-island-progress={island ? JSON.stringify(progress) : undefined}
      data-cabin-progress={cabin ? JSON.stringify(progress) : undefined}
    >
      <Boundary>
        <Canvas
          key={reset}
          shadows
          frameloop={boxHouse ? "demand" : animate ? "always" : "demand"}
          camera={{ position: [7.5, 5.5, 8.5], fov: 35 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          fallback={
            <div className="world-fallback">
              3D is unavailable. Use the toolbar to open tasks and deliverables.
            </div>
          }
        >
          <FixedVisualSize />
          {pending && <ModuleSilhouettes progress={progress} />}
          {cabin ? (
            <CabinLighting />
          ) : island ? (
            <IslandLighting />
          ) : boxHouse ? (
            <BoxHouseLighting />
          ) : (
            <>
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
            </>
          )}
          {personal ? (
            <CityScene stage={stage} />
          ) : template === "treehouse" ? (
            <group scale={CABIN_WORLD_SCALE} position={[0, CABIN_WORLD_Y, 0]}>
              <CabinDragInput drag={cabinDrag.current} />
              <CabinScene
                progress={FULL_CABIN}
                buildInLayers
                drag={cabinDrag.current}
                motionEnabled={animate || document.hidden}
                paused={document.hidden}
              />
            </group>
          ) : template === "dollhouse" ? (
            <group position={[0, -0.85, 0]}>
              <BoxHouseScene
                progress={boxModules(1)}
                open={boxOpen}
                onOpenChange={setBoxOpen}
                motionEnabled={animate}
                onTransitionStateChange={(state) =>
                  setBoxBusy(state === "opening" || state === "closing")
                }
              />
            </group>
          ) : (
            <IslandInteraction enabled={animate && waterStarted}>
              <IslandScene
                progress={islandModules(1)}
                animate={animate}
                showClouds={progress.details === 1}
              />
            </IslandInteraction>
          )}
          <SceneResidents
            data={data}
            tasks={tasks}
            onSelect={onSelect}
            chatTarget={chatTarget}
            boxOpen={boxOpen && !boxBusy}
            personal={personal}
            building={!island && !boxHouse && !cabin && (building || working)}
            celebrating={celebrating}
            project={!personal ? project : undefined}
            animate={animate}
          />
          {!island && !pending && (
            <ContactShadows
              position={[0, -0.91, 0]}
              opacity={0.25}
              scale={12}
              blur={2.8}
              far={5}
            />
          )}
          <OrbitControls
            makeDefault
            target={[0, cabin ? 1.45 : island ? 0.6 : 0.85, 0]}
            enablePan={false}
            minDistance={7}
            maxDistance={17}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2.2}
          />
        </Canvas>
      </Boundary>
      {!island && !boxHouse && !cabin && (building || working) && (
        <div className="build-notice" role="status">
          {personal ? "Building the city" : "Build Progress"} ·{" "}
          {personal ? cityStages[stage] : sceneConfig[template].stages[stage]}
        </div>
      )}
    </div>
  );
}
