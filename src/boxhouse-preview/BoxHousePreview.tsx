import { BoxHouseLighting } from "@/scene/boxhouse/BoxHouseLighting";
import { BrandLogo } from "@/components/BrandLogo";
import { RESET_STICKERS } from "../scene/boxhouse/stickerPlacement";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import {
  ArrowCounterClockwise,
  CaretDown,
  Cube,
  SlidersHorizontal,
  Sparkle,
  X,
  Armchair,
  HouseSimple,
} from "@phosphor-icons/react";
import { PerspectiveCamera } from "three";
import { BoxHouseScene } from "../scene/boxhouse/BoxHouseScene";
import {
  allModules,
  MODULES,
  NODES,
  resolveProgress,
  type BoxHouseProgress,
  type ModuleId,
  type TransitionState,
} from "../scene/boxhouse/boxHouseConfig";
import "./boxhouse-preview.css";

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
      <div className="bh-fallback">
        <p>Couldn't load the scene</p>
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function CameraRig({
  revision,
  direction,
}: {
  revision: number;
  direction: "front" | "back" | "side";
}) {
  const ref = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = size.width < 600 ? 48 : 36;
      camera.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, size.width, invalidate]);
  useEffect(() => {
    camera.position.set(
      ...((direction === "back"
        ? [-8, 9, -10]
        : direction === "side"
          ? [13, 8, 0]
          : [8, 10, 10]) as [number, number, number]),
    );
    ref.current?.target.set(0, 2, 0);
    ref.current?.update();
    invalidate();
  }, [revision, direction, camera, invalidate]);
  return (
    <OrbitControls
      ref={ref}
      makeDefault
      target={[0, 2, 0]}
      enablePan={false}
      enableDamping={false}
      minDistance={9}
      maxDistance={20}
      minPolarAngle={0.35}
      maxPolarAngle={1.43}
    />
  );
}
function Diagnostics() {
  const { gl, scene } = useThree();
  const last = useRef(0);
  const samples = useRef<
    { time: number; duration: number; interval: number }[]
  >([]);
  const frames = useRef(0);
  useFrame(({ clock, camera }, delta) => {
    const before = performance.now();
    // Render after the contact-shadow passes so diagnostics measure the actual scene.
    gl.render(scene, camera);
    frames.current++;
    if (import.meta.env.DEV) {
      samples.current.push({
        time: before,
        duration: performance.now() - before,
        interval: delta * 1000,
      });
      samples.current = samples.current.filter((s) => before - s.time < 10000);
    }
    if (!import.meta.env.DEV || clock.elapsedTime - last.current < 0.2) return;
    last.current = clock.elapsedTime;
    const hinge = scene.getObjectByName("boxhouse-hinge");
    gl.domElement.dataset.lidAngle = String(
      Math.round(((hinge?.rotation.x ?? 0) * -180) / Math.PI),
    );
    gl.domElement.dataset.triangles = String(gl.info.render.triangles);
    gl.domElement.dataset.drawCalls = String(gl.info.render.calls);
    gl.domElement.dataset.frames = String(frames.current);
    const peels: unknown[] = [];
    scene.traverse((object) => {
      if (object.name.startsWith("sticker-peel-") && object.userData.peel)
        peels.push({ name: object.name, ...object.userData.peel });
    });
    gl.domElement.dataset.stickerPeels = JSON.stringify(peels);
    const p95 = (list: number[]) =>
      list.length
        ? list
            .sort((a, b) => a - b)
            [Math.floor((list.length - 1) * 0.95)].toFixed(2)
        : "0";
    gl.domElement.dataset.renderP95 = p95(
      samples.current.map((s) => s.duration),
    );
    gl.domElement.dataset.frameP95 = p95(
      samples.current.filter((s) => s.interval < 250).map((s) => s.interval),
    );
    gl.domElement.dataset.sampleCount = String(samples.current.length);
  }, 1);
  return null;
}
const ICONS = { shell: Cube, furniture: Armchair, details: Sparkle };
export default function BoxHousePreview() {
  const [progress, setProgress] = useState<BoxHouseProgress>(allModules(1));
  const [open, setOpen] = useState(true),
    [state, setState] = useState<TransitionState>("opened");
  const [panel, setPanel] = useState(true),
    [motion, setMotion] = useState(true);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [paused, setPaused] = useState(document.hidden);
  const [view, setView] = useState<{
    direction: "front" | "back" | "side";
    revision: number;
  }>({ direction: "front", revision: 0 });
  const resolved = resolveProgress(progress);
  const busy = state === "opening" || state === "closing";
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    const visible = () => setPaused(document.hidden);
    media.addEventListener("change", change);
    document.addEventListener("visibilitychange", visible);
    return () => {
      media.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  useEffect(() => {
    if (!resolved.canToggle) setOpen(true);
  }, [resolved.canToggle]);
  function changeNode(id: ModuleId, index: number) {
    setProgress((previous) => ({ ...previous, [id]: NODES[index] }));
  }
  function changeView(direction: "front" | "back" | "side") {
    setView((v) => ({ direction, revision: v.revision + 1 }));
  }
  const toggleLabel = !resolved.canToggle
    ? "Reach 60% case progress to unlock the lid."
    : state === "opening"
      ? "Opening…"
      : state === "closing"
        ? "Closing…"
        : open
          ? "Close Case"
          : "Open Case";
  return (
    <main
      className={`bh-workshop ${panel ? "bh-with-panel" : ""}`}
      data-open={open}
      data-transition={state}
      data-progress={JSON.stringify(progress)}
    >
      <header className="bh-header">
        <div className="bh-brand">
          <BrandLogo />
          <span className="bh-divider" />
          <span className="bh-workshop-name">Pocket House Workshop</span>
        </div>
        <button
          className="bh-text-button"
          onClick={() => setPanel(!panel)}
          aria-controls="bh-controls"
          aria-expanded={panel}
        >
          <SlidersHorizontal size={19} />
          {panel ? "Hide milestones" : "Milestones"}
        </button>
      </header>
      <section className="bh-stage" aria-label="Interactive 3D pocket house">
        <div className="bh-intro">
          <p>Pocket House</p>
          <h1>A home in a case</h1>
          <span>
            {resolved.complete
              ? "Pocket House is complete."
              : "Preview the case, furnishings, and finishing details."}
          </span>
        </div>
        <div className="bh-canvas">
          <SceneBoundary>
            <Suspense
              fallback={<div className="bh-fallback">Loading scene…</div>}
            >
              <Canvas
                shadows
                frameloop="demand"
                camera={{ position: [8, 7.2, 10], fov: 36 }}
                dpr={[1, 1.5]}
                gl={{ antialias: true, alpha: true }}
                fallback={
                  <div className="bh-fallback">
                    This 3D scene requires WebGL.
                  </div>
                }
              >
                <BoxHouseLighting />
                <BoxHouseScene
                  progress={progress}
                  open={open}
                  onOpenChange={setOpen}
                  showStickerControls
                  motionEnabled={motion && !reduced}
                  paused={paused}
                  onTransitionStateChange={setState}
                />
                <ContactShadows
                  position={[0, -0.025, 0]}
                  scale={13}
                  far={8}
                  opacity={0.22}
                  blur={2.8}
                  resolution={256}
                />
                <CameraRig {...view} />
                <Diagnostics />
              </Canvas>
            </Suspense>
          </SceneBoundary>
        </div>
        <div className="bh-scene-actions">
          <button
            className="bh-primary"
            onClick={() => setOpen(!open)}
            disabled={!resolved.canToggle || busy}
          >
            <Cube size={18} />
            {toggleLabel}
          </button>
          <button
            className="bh-icon-button"
            aria-label="Reset view"
            title="Reset view"
            onClick={() => changeView("front")}
          >
            <ArrowCounterClockwise size={19} />
          </button>
        </div>
        <p className="bh-gesture" aria-live="polite">
          {reduced ? "Reduced motion enabled · " : ""}Click the lid to open or close it · Drag to rotate ·
          Scroll or pinch to zoom
          <br />
          Hover to lift a sticker edge · Drag stickers to rearrange them
        </p>
      </section>
      {panel && (
        <aside
          id="bh-controls"
          className="bh-controls"
          aria-label="Pocket House milestones"
        >
          <div className="bh-panel-heading">
            <div>
              <p>Scene Progress</p>
              <h2>Milestones</h2>
            </div>
            <button
              className="bh-icon-button"
              aria-label="Collapse milestones"
              onClick={() => setPanel(false)}
            >
              <X size={20} />
            </button>
          </div>
          <p className="bh-panel-note">Choose a stage for each module.</p>
          {MODULES.map((module) => {
            const index = NODES.indexOf(resolved[module.id]);
            const Icon = ICONS[module.id];
            return (
              <section
                className="bh-module"
                key={module.id}
                data-module={module.id}
                data-node={resolved[module.id]}
              >
                <div className="bh-module-title">
                  <Icon size={21} weight="light" />
                  <h3>{module.name}</h3>
                  <span>
                    {["Not Started", "Early Build", "Main Structure", "Completed"][index]}
                  </span>
                </div>
                <div className="bh-slider">
                  <div className="bh-track" aria-hidden="true">
                    <span style={{ width: `${(index / 3) * 100}%` }} />
                    {NODES.map((n, i) => (
                      <i
                        key={n}
                        style={{ left: `${(i / 3) * 100}%` }}
                        className={i <= index ? "is-built" : ""}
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
                    aria-valuetext={`${resolved[module.id]} ${module.stages[index]}`}
                    onChange={(e) =>
                      changeNode(module.id, Number(e.target.value))
                    }
                  />
                </div>
                <div className="bh-node-labels">
                  {NODES.map((n, i) => (
                    <button
                      key={n}
                      onClick={() => changeNode(module.id, i)}
                      aria-pressed={i === index}
                      aria-label={`${module.name} ${n}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="bh-module-description" aria-live="polite">
                  {module.stages[index]}
                </p>
              </section>
            );
          })}
          {resolved.waiting.length > 0 && (
            <div className="bh-waiting" role="status">
              {resolved.waiting.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
          )}
          <div className="bh-presets">
            <button onClick={() => setProgress(allModules(0))}>Reset Progress</button>
            <button onClick={() => setProgress(allModules(1))}>
              Preview Completed Scene <Sparkle size={15} />
            </button>
          </div>
          <details className="bh-options">
            <summary>
              View & Motion <CaretDown size={14} />
            </summary>
            <div className="bh-view-buttons">
              <button onClick={() => changeView("front")}>Front</button>
              <button onClick={() => changeView("side")}>Side</button>
              <button onClick={() => changeView("back")}>Back</button>
              <button
                onClick={() => window.dispatchEvent(new Event(RESET_STICKERS))}
              >
                Reset Lid Stickers
              </button>
            </div>
            <label>
              <input
                type="checkbox"
                checked={motion && !reduced}
                disabled={reduced}
                onChange={(e) => setMotion(e.target.checked)}
              />
              Motion
            </label>
          </details>
        </aside>
      )}
    </main>
  );
}
