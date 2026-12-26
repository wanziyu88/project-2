import { BrandLogo } from "@/components/BrandLogo";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { OrthographicCamera, PCFShadowMap, Vector3 } from "three";
import { CabinScene } from "../scene/cabin/CabinScene";
import { TREE_LEAN, type CabinDrag } from "../scene/cabin/treeMotion";
import {
  CABIN_COPY,
  CABIN_MODULES,
  CABIN_NODES,
  EMPTY_CABIN,
  FULL_CABIN,
  resolveCabin,
  type CabinProgress,
} from "../scene/cabin/cabinState";
import "./cabin-preview.css";

type View = "default" | "front" | "side" | "back";
const VIEWS: Record<View, [number, number, number]> = {
  default: [9, 7.5, 12],
  front: [0, 5.7, 15],
  side: [15, 5.7, 0],
  back: [0, 5.7, -15],
};
function CameraRig({
  view,
  serial,
  drag,
}: {
  view: View;
  serial: number;
  drag: CabinDrag;
}) {
  const { camera, size, invalidate, gl } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const pointers = useRef(new Set<number>()),
    angles = useRef({ az: 0, polar: 0, ready: false });
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button === 0) {
        pointers.current.add(e.pointerId);
        invalidate();
      }
    };
    const up = (e: PointerEvent) => {
      pointers.current.delete(e.pointerId);
      invalidate();
    };
    const reset = () => {
      pointers.current.clear();
      drag.x = drag.z = 0;
      invalidate();
    };
    gl.domElement.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", reset);
    return () => {
      gl.domElement.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", reset);
    };
  }, [gl, drag, invalidate]);
  useFrame((_, dt) => {
    if (!controls.current) return;
    const az = controls.current.getAzimuthalAngle(),
      polar = controls.current.getPolarAngle();
    const last = angles.current;
    const deltaAz = Math.atan2(Math.sin(az - last.az), Math.cos(az - last.az));
    const deltaPolar = polar - last.polar;
    const dragging = pointers.current.size === 1 && last.ready;
    const speed = 0.016 / Math.max(1 / 120, Math.min(dt, 0.04));
    let x = dragging
      ? (deltaAz * Math.cos(az) + deltaPolar * Math.sin(az)) * speed
      : 0;
    let z = dragging
      ? (-deltaAz * Math.sin(az) + deltaPolar * Math.cos(az)) * speed
      : 0;
    const magnitude = Math.hypot(x, z);
    if (magnitude > TREE_LEAN) {
      x *= TREE_LEAN / magnitude;
      z *= TREE_LEAN / magnitude;
    }
    const ease = 1 - Math.exp(-Math.min(dt, 0.04) / 0.09);
    drag.x += (x - drag.x) * ease;
    drag.z += (z - drag.z) * ease;
    if (!dragging && Math.hypot(drag.x, drag.z) < 0.00002) drag.x = drag.z = 0;
    if (drag.x || drag.z) invalidate();
    last.az = az;
    last.polar = polar;
    last.ready = true;
  }, -2);
  useEffect(() => {
    camera.position.copy(new Vector3(...VIEWS[view]));
    camera.lookAt(0, 2.8, 0);
    if (controls.current) {
      controls.current.target.set(0, 2.8, 0);
      controls.current.update();
    }
    invalidate();
  }, [camera, view, serial, invalidate]);
  useEffect(() => {
    const c = camera as OrthographicCamera;
    c.zoom = Math.min(size.width / 10.5, size.height / 8.7, 82);
    c.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, view, serial, invalidate]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 2.8, 0]}
      enablePan={false}
      enableDamping
      dampingFactor={0.1}
      minPolarAngle={0.32}
      maxPolarAngle={Math.PI / 2 - 0.11}
      minZoom={22}
      maxZoom={140}
      rotateSpeed={0.7}
      zoomSpeed={0.7}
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
      <div className="cabin-error">
        <h2>Couldn't load the scene</h2>
        <p>Reload this page or open it in a browser that supports WebGL.</p>
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    ) : (
      this.props.children
    );
  }
}

function useMotionPreference() {
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(query.matches),
      visibility = () => setHidden(document.hidden);
    query.addEventListener("change", change);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      query.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return { reduced, hidden };
}

export default function CabinPreview() {
  const [progress, setProgress] = useState<CabinProgress>({ ...FULL_CABIN });
  const [view, setView] = useState<View>("default");
  const [serial, setSerial] = useState(0);
  const [motion, setMotion] = useState(true);
  const [panel, setPanel] = useState(true);
  const drag = useRef<CabinDrag>({ x: 0, z: 0 });
  const { reduced, hidden } = useMotionPreference();
  const resolved = resolveCabin(progress);
  const completed = CABIN_MODULES.filter(
    (key) => resolved.nodes[key] === 1,
  ).length;
  const selectView = (next: View) => {
    setView(next);
    setSerial((v) => v + 1);
  };
  return (
    <main className="cabin-app">
      <header className="cabin-header">
        <a
          className="cabin-brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            selectView("default");
          }}
        >
          <BrandLogo />
        </a>
        <span className="cabin-edition">
          Scene Workshop <i /> 03
        </span>
      </header>
      <div className="cabin-layout">
        <section className="cabin-stage" aria-label="3D autumn treehouse preview">
          <div className="cabin-title">
            <span className="cabin-eyebrow">A LITTLE HOME IN THE WOODS</span>
            <h1>
              Autumn Treehouse
            </h1>
            <p>Preview the forest, staircase, treehouse, and woodland details.</p>
          </div>
          <SceneBoundary>
            <Canvas
              orthographic
              shadows={{ type: PCFShadowMap }}
              dpr={[1, 1.5]}
              frameloop="demand"
              camera={{ position: VIEWS.default, zoom: 65, near: 0.1, far: 80 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
              }}
            >
              <ambientLight intensity={0.85} />
              <hemisphereLight args={["#fff9eb", "#b4c7bd", 1.5]} />
              <directionalLight
                position={[-3, 12, 5]}
                intensity={2.1}
                color="#fff4df"
                castShadow
                shadow-radius={4}
                shadow-mapSize={[1024, 1024]}
                shadow-camera-left={-7}
                shadow-camera-right={7}
                shadow-camera-top={8}
                shadow-camera-bottom={-6}
                shadow-camera-near={0.1}
                shadow-camera-far={30}
                shadow-bias={-0.0004}
                shadow-normalBias={0.035}
              />
              <directionalLight
                position={[5, 5, -5]}
                intensity={0.75}
                color="#dcefe7"
              />
              <CabinScene
                progress={progress}
                motionEnabled={motion && !reduced}
                paused={hidden}
                drag={drag.current}
              />
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.355, 0]}
                receiveShadow
              >
                <planeGeometry args={[200, 200]} />
                <shadowMaterial transparent opacity={0.13} />
              </mesh>
              <CameraRig view={view} serial={serial} drag={drag.current} />
            </Canvas>
          </SceneBoundary>
          <div className="cabin-stage-footer">
            <span>
              <span className="cabin-status-dot" />{" "}
              {completed === 4
                ? "Treehouse complete"
                : `Completed ${completed} / 4 modules`}
            </span>
            <span>Drag to orbit · Scroll to zoom</span>
          </div>
          <div className="cabin-viewbar" role="group" aria-label="Camera views">
            {(
              [
                ["default", "Default"],
                ["front", "Front"],
                ["side", "Side"],
                ["back", "Back"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => selectView(key)}
                aria-pressed={view === key}
              >
                {label}
              </button>
            ))}
            <span className="cabin-divider" />
            <button onClick={() => selectView("default")} title="Reset view">
              ↺ Reset
            </button>
          </div>
        </section>
        <aside
          className={`cabin-panel ${panel ? "" : "is-collapsed"}`}
          aria-label="Build milestones"
        >
          <button
            className="cabin-panel-heading"
            onClick={() => setPanel(!panel)}
            aria-expanded={panel}
          >
            <span>
              <small>BUILD THE LITTLE WORLD</small>
              <strong>Build Progress</strong>
            </span>
            <span className="cabin-fold">{panel ? "−" : "+"}</span>
          </button>
          {panel && (
            <div className="cabin-panel-content">
              <p className="cabin-panel-intro">
                Choose a stage for each module.
              </p>
              <div className="cabin-presets">
                <button onClick={() => setProgress({ ...EMPTY_CABIN })}>
                  Reset Progress
                </button>
                <button onClick={() => setProgress({ ...FULL_CABIN })}>
                  Preview Completed Scene
                </button>
                <button
                  title="Complete the stairs and details before starting the forest and house"
                  onClick={() =>
                    setProgress({ forest: 0, house: 0, stairs: 1, details: 1 })
                  }
                >
                  Preview locked stages
                </button>
              </div>
              {CABIN_MODULES.map((key, index) => {
                const copy = CABIN_COPY[key],
                  node = resolved.nodes[key];
                return (
                  <section className="cabin-module" key={key}>
                    <div className="cabin-module-title">
                      <span className="cabin-module-number">0{index + 1}</span>
                      <div>
                        <h2>{copy.name}</h2>
                        <p>{copy.subtitle}</p>
                      </div>
                      <output htmlFor={`cabin-${key}`}>
                        {progress[key].toFixed(2)}
                      </output>
                    </div>
                    <input
                      id={`cabin-${key}`}
                      aria-label={`${copy.name} progress`}
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={progress[key]}
                      style={
                        {
                          "--progress": `${progress[key] * 100}%`,
                        } as React.CSSProperties
                      }
                      onChange={(e) =>
                        setProgress((current) => ({
                          ...current,
                          [key]: Number(e.target.value),
                        }))
                      }
                    />
                    <div className="cabin-nodes">
                      {CABIN_NODES.map((value) => (
                        <button
                          key={value}
                          style={{ left: `${value * 100}%` }}
                          aria-label={`${copy.name} ${value}`}
                          aria-pressed={node === value}
                          onClick={() =>
                            setProgress((current) => ({
                              ...current,
                              [key]: value,
                            }))
                          }
                        >
                          <i />
                          {value}
                        </button>
                      ))}
                    </div>
                    <p className="cabin-stage-description">
                      {copy.states[CABIN_NODES.indexOf(node)]}
                    </p>
                    {resolved.waits[key] && (
                      <p className="cabin-wait" role="status">
                        {resolved.waits[key]}
                      </p>
                    )}
                  </section>
                );
              })}
              <div className="cabin-motion">
                <div>
                  <strong>Forest Motion</strong>
                  <p>
                    {reduced
                      ? "Reduced motion enabled"
                      : "Interactive treetops, squirrels, and birds"}
                  </p>
                </div>
                <button
                  className="cabin-switch"
                  role="switch"
                  aria-label="Forest Motion"
                  aria-checked={motion && !reduced}
                  disabled={reduced}
                  onClick={() => setMotion((v) => !v)}
                >
                  <i />
                </button>
              </div>
              <p className="cabin-note">Standalone preview · Milestones are for testing</p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
