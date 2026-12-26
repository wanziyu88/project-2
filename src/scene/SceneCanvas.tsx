import { Component, type ReactNode, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { TreehouseScene } from "./TreehouseScene";
import type { Member, Task } from "@/types";
import {
  ArrowCounterClockwise,
  Cube,
  ArrowsOut,
  ArrowsIn,
} from "@phosphor-icons/react";
class SceneBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="scene-fallback">
        Couldn't load the 3D scene. Use a browser that supports WebGL.
        <br />
        Tasks and deliverables are still available.
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function SceneCanvas(props: {
  stage: number;
  colors: Record<string, string>;
  members: Member[];
  tasks: Task[];
}) {
  const [reset, setReset] = useState(0);
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={`scene-viewport ${expanded ? "expanded" : ""}`}>
      <div className="scene-watermark">OUR LITTLE WORLD</div>
      <div className="scene-label">
        <Cube size={15} /> Woodland Treehouse <span>Treehouse</span>
      </div>
      <SceneBoundary>
        <Canvas
          key={reset}
          shadows
          camera={{ position: [7.5, 5.5, 8.5], fov: 35 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: true }}
          fallback={
            <div className="scene-fallback">WebGL isn't available in this browser.</div>
          }
        >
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
            color="#c6dfed"
          />
          <TreehouseScene {...props} />
          <ContactShadows
            position={[0, -0.91, 0]}
            opacity={0.28}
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
      </SceneBoundary>
      <div className="scene-hint">Drag to rotate · Scroll to zoom · Select a companion</div>
      <div className="scene-controls">
        <button aria-label="Reset view" onClick={() => setReset((n) => n + 1)}>
          <ArrowCounterClockwise size={18} />
        </button>
        <button
          aria-label={expanded ? "Exit expanded view" : "Expand scene"}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <ArrowsIn size={18} /> : <ArrowsOut size={18} />}
        </button>
      </div>
    </div>
  );
}
