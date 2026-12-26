import { BrandLogo } from "@/components/BrandLogo";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PerspectiveCamera } from "three";
import {
  ArrowCounterClockwise,
  Cube,
  House,
  Leaf,
  Sparkle,
  Waves,
  SunHorizon,
  ArrowDown,
  X,
} from "@phosphor-icons/react";
import { IslandInteraction } from "./IslandInteraction";
import { Environment, Lightformer } from "@react-three/drei";
import { IslandScene } from "./IslandScene";
import {
  allModules,
  INITIAL_PROGRESS,
  MODULES,
  NODES,
  NODE_NAMES,
  type IslandProgress,
  type ModuleId,
} from "./islandConfig";
import { preservedFov } from "../cameraScale";
import "./island-preview.css";

const ICONS = {
  water: Waves,
  beach: SunHorizon,
  house: House,
  palms: Leaf,
  details: Sparkle,
};
type View = { direction: "default" | "bottom"; revision: number };

function PreviewDiagnostics() {
  const { gl, camera, scene } = useThree();
  const sample = useRef({ elapsed: 0, frames: 0 });
  useFrame((_, delta) => {
    if (!import.meta.env.DEV) return;
    sample.current.elapsed += delta;
    sample.current.frames++;
    if (sample.current.elapsed < 0.5) return;
    const c = gl.domElement;
    c.dataset.camera = camera.position
      .toArray()
      .map((v) => v.toFixed(4))
      .join(",");
    c.dataset.fps = String(
      Math.round(sample.current.frames / sample.current.elapsed),
    );
    const names: string[] = [];
    scene.traverse((o) => {
      if (o.name.startsWith("marine-") && o.name !== "marine-life")
        names.push(o.name);
    });
    c.dataset.animals = names.join(",");
    sample.current = { elapsed: 0, frames: 0 };
  });
  return null;
}

function CameraRig({ view, rotate }: { view: View; rotate: boolean }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = preservedFov(size.width, size.height);
      camera.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, size.width, size.height, invalidate]);
  useEffect(() => {
    camera.position.set(7.5, view.direction === "bottom" ? -6 : 5.5, 8.5);
    controls.current?.target.set(0, 0.6, 0);
    controls.current?.update();
    invalidate();
  }, [camera, view, invalidate]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 0.6, 0]}
      enablePan={false}
      enableDamping={false}
      minDistance={7}
      maxDistance={19}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      autoRotate={rotate}
      autoRotateSpeed={0.45}
    />
  );
}

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="island-fallback">
        <Cube size={32} />
        <p>Couldn't load the scene</p>
        <button onClick={() => window.location.reload()}>Reload</button>
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function IslandPreview() {
  const [progress, setProgress] = useState<IslandProgress>({
    ...INITIAL_PROGRESS,
  });
  const [view, setView] = useState<View>({ direction: "default", revision: 0 });
  const [rotate, setRotate] = useState(false);
  const [motion, setMotion] = useState(true);
  const [visible, setVisible] = useState(!document.hidden);
  const [rippling, setRippling] = useState(false);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const [panelOpen, setPanelOpen] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReducedMotion(media.matches);
      if (media.matches) setRotate(false);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const animate = motion && !reducedMotion && visible;
  function changeNode(id: ModuleId, index: number) {
    setProgress((previous) => ({ ...previous, [id]: NODES[index] }));
  }
  function changeView(direction: View["direction"]) {
    setView((previous) => ({ direction, revision: previous.revision + 1 }));
  }
  return (
    <main
      className={`island-workshop ${panelOpen ? "has-controls" : "scene-only"}`}
    >
      <header className="island-header">
        <div className="island-brand">
          <BrandLogo />
          <i />
          <span className="workshop-label">Scene Workshop</span>
        </div>
        <button
          className="island-text-button"
          onClick={() => setPanelOpen((open) => !open)}
          aria-expanded={panelOpen}
          aria-controls="island-controls"
        >
          <Cube size={18} />
          {panelOpen ? "Hide milestones" : "Milestones"}
        </button>
      </header>
      <section
        className="island-stage"
        aria-label="Interactive 3D island"
        data-progress={JSON.stringify(progress)}
      >
        <div className="island-intro">
          <span>3D Scene Preview</span>
          <h1>Island Workshop</h1>
          <p>Preview the beach, water, house, palms, and finishing details.</p>
        </div>
        <div className="island-canvas">
          <SceneBoundary>
            <Suspense
              fallback={<div className="island-fallback">Loading scene…</div>}
            >
              <Canvas
                camera={{ position: [7.5, 5.5, 8.5], fov: 35 }}
                shadows
                dpr={1}
                frameloop={
                  animate &&
                  (progress.water >= 0.6 || progress.details >= 0.6 || rotate)
                    ? "always"
                    : "demand"
                }
                gl={{ alpha: true, antialias: true }}
                fallback={
                  <div className="island-fallback">
                    This 3D scene requires WebGL.
                  </div>
                }
              >
                <ambientLight intensity={0.65} />
                <hemisphereLight args={["#fffdf5", "#b3c9c2", 0.85]} />
                <directionalLight
                  position={[-3, 8, 5]}
                  intensity={2.1}
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                  shadow-camera-left={-5}
                  shadow-camera-right={5}
                  shadow-camera-top={5}
                  shadow-camera-bottom={-5}
                  shadow-normalBias={0.035}
                />
                <directionalLight
                  position={[5, 3, -4]}
                  intensity={0.7}
                  color="#d8f8ef"
                />
                <directionalLight
                  position={[0, -5, 3]}
                  intensity={0.45}
                  color="#e6f4e8"
                />
                <Environment resolution={64} frames={1}>
                  <Lightformer
                    form="rect"
                    intensity={2}
                    color="#f6fff9"
                    scale={[6, 3, 1]}
                    position={[-3, 6, 4]}
                    rotation={[-Math.PI / 3, 0, 0]}
                  />
                  <Lightformer
                    form="rect"
                    intensity={1}
                    color="#ceeade"
                    scale={[4, 2, 1]}
                    position={[4, 3, -3]}
                    rotation={[0, Math.PI, 0]}
                  />
                </Environment>
                <IslandInteraction enabled={animate && progress.water >= 0.3}>
                  <IslandScene
                    progress={progress}
                    animate={animate}
                    onRipple={setRippling}
                  />
                </IslandInteraction>
                <CameraRig view={view} rotate={rotate && animate} />
                {import.meta.env.DEV && <PreviewDiagnostics />}
              </Canvas>
            </Suspense>
          </SceneBoundary>
        </div>
        <div className="island-view-controls">
          <button className="island-tool" onClick={() => changeView("default")}>
            <ArrowCounterClockwise size={17} />
            Default View
          </button>
          <button className="island-tool" onClick={() => changeView("bottom")}>
            <ArrowDown size={17} />
            Bottom View
          </button>
          <label className="island-motion">
            <input
              type="checkbox"
              checked={motion && !reducedMotion}
              disabled={reducedMotion}
              onChange={(e) => setMotion(e.target.checked)}
            />
            Motion
          </label>
          {!reducedMotion && (
            <label className="island-rotate">
              <input
                type="checkbox"
                checked={rotate}
                disabled={!motion}
                onChange={(event) => setRotate(event.target.checked)}
              />
              Auto Rotate
            </label>
          )}
        </div>
        <p
          className="island-gesture"
          aria-live="polite"
          data-rippling={rippling}
        >
          {reducedMotion
            ? "Reduced motion enabled · Drag to rotate"
            : rippling
              ? "Ripples fading · Drag land to rotate"
              : animate && progress.water >= 0.3
                ? "Drag water for ripples · Drag land to rotate · Scroll to zoom"
                : "Drag to rotate · Scroll or pinch to zoom"}
        </p>
      </section>
      {panelOpen && (
        <aside
          id="island-controls"
          className="island-controls"
          aria-label="Island milestones"
        >
          <div className="island-panel-heading">
            <div>
              <span className="panel-eyebrow">Scene Progress</span>
              <h2>Milestones</h2>
            </div>
            <button
              className="island-close"
              onClick={() => setPanelOpen(false)}
              aria-label="Collapse milestones"
            >
              <X size={18} />
            </button>
          </div>
          <p className="island-panel-note">
            Choose a stage for each module.
          </p>
          <div className="island-module-list">
            {MODULES.map((module) => {
              const index = NODES.indexOf(progress[module.id]);
              const Icon = ICONS[module.id];
              return (
                <section
                  className="island-module"
                  key={module.id}
                  aria-labelledby={`title-${module.id}`}
                  data-module={module.id}
                  data-node={progress[module.id]}
                >
                  <div className="module-heading">
                    <span className="module-icon">
                      <Icon size={20} weight="light" />
                    </span>
                    <h3 id={`title-${module.id}`}>{module.name}</h3>
                    <span className="module-stage">{NODE_NAMES[index]}</span>
                  </div>
                  <div
                    className="node-slider"
                    style={
                      {
                        "--node-fill": `${(index / 3) * 100}%`,
                      } as CSSProperties
                    }
                  >
                    <div className="node-track" aria-hidden="true">
                      <div />
                      {NODES.map((node, i) => (
                        <span
                          key={node}
                          className={i <= index ? "is-built" : ""}
                          style={{ left: `${(i / 3) * 100}%` }}
                        />
                      ))}
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      step="1"
                      value={index}
                      aria-label={`${module.name}Build Stage`}
                      aria-valuetext={`${progress[module.id]} ${NODE_NAMES[index]} ${module.stages[index]}`}
                      onChange={(event) =>
                        changeNode(module.id, Number(event.target.value))
                      }
                    />
                  </div>
                  <div className="node-labels">
                    {NODES.map((node, i) => (
                      <button
                        key={node}
                        aria-label={`${module.name} ${node} ${module.stages[i]}`}
                        aria-pressed={i === index}
                        onClick={() => changeNode(module.id, i)}
                      >
                        {node}
                      </button>
                    ))}
                  </div>
                  <p className="module-description" aria-live="polite">
                    {module.stages[index]}
                  </p>
                </section>
              );
            })}
          </div>
          <div className="island-panel-actions">
            <button onClick={() => setProgress(allModules(0))}>Reset Progress</button>
            <button
              className="island-primary"
              onClick={() => setProgress(allModules(1))}
            >
              Preview Completed Scene
              <ArrowDown size={15} style={{ transform: "rotate(-90deg)" }} />
            </button>
          </div>
        </aside>
      )}
    </main>
  );
}
