import { Canvas, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { MeshStandardMaterial } from "three";
import type { SceneTemplate } from "@/types";
import { CabinScene } from "./cabin/CabinScene";
import { FULL_CABIN } from "./cabin/cabinState";
import { CABIN_WORLD_SCALE, CABIN_WORLD_Y } from "./cabin/cabinIntegration";
import { BoxHouseScene } from "./boxhouse/BoxHouseScene";
import { allModules as allBoxModules } from "./boxhouse/boxHouseConfig";
import { IslandScene } from "./island/IslandScene";
import { allModules } from "./island/islandConfig";

function WhiteModelMaterial() {
  const { scene, invalidate } = useThree();
  const material = useMemo(() => new MeshStandardMaterial({ color: "#fff", roughness: .9 }), []);
  useLayoutEffect(() => {
    const previous = scene.overrideMaterial;
    scene.overrideMaterial = material;
    invalidate();
    return () => { scene.overrideMaterial = previous; material.dispose(); };
  }, [scene, invalidate, material]);
  return null;
}
export default function TemplatePreview({
  template,
}: {
  template: SceneTemplate;
}) {
  return (
    <div className="template-preview" aria-hidden="true">
      <Canvas
        key={template}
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
        fallback={null}
      >
        <WhiteModelMaterial />
        <hemisphereLight args={["#fff", "#9a9a9a", 1.1]} />
        <directionalLight position={[-4, 7, 6]} intensity={2.2} />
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
          <IslandScene showClouds={false} progress={allModules(1)} animate={false} />
        )}
      </Canvas>
    </div>
  );
}
