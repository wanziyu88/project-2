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
        <p>场景暂时没有加载成功</p>
        <button onClick={() => location.reload()}>重新加载</button>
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
    ? "箱体建到 0.6 后可开合"
    : state === "opening"
      ? "正在打开"
      : state === "closing"
        ? "正在合上"
        : open
          ? "合上箱屋"
          : "打开箱屋";
  return (
    <main
      className={`bh-workshop ${panel ? "bh-with-panel" : ""}`}
      data-open={open}
      data-transition={state}
      data-progress={JSON.stringify(progress)}
    >
      <header className="bh-header">
        <div className="bh-brand">
          <HouseSimple size={25} weight="light" />
          <span>
            GridTogether<span className="bh-dot">.</span>
          </span>
          <span className="bh-divider" />
          <span className="bh-workshop-name">箱屋工坊</span>
        </div>
        <button
          className="bh-text-button"
          onClick={() => setPanel(!panel)}
          aria-controls="bh-controls"
          aria-expanded={panel}
        >
          <SlidersHorizontal size={19} />
          {panel ? "专注查看" : "建设节点"}
        </button>
      </header>
      <section className="bh-stage" aria-label="可旋转与开合的箱屋三维场景">
        <div className="bh-intro">
          <p>方寸之间</p>
          <h1>箱中小屋</h1>
          <span>
            {resolved.complete
              ? "每个小角落，都已安放妥当。"
              : "一点一点，搭建我们的日常。"}
          </span>
        </div>
        <div className="bh-canvas">
          <SceneBoundary>
            <Suspense
              fallback={<div className="bh-fallback">正在搭建小屋…</div>}
            >
              <Canvas
                shadows
                frameloop="demand"
                camera={{ position: [8, 7.2, 10], fov: 36 }}
                dpr={[1, 1.5]}
                gl={{ antialias: true, alpha: true }}
                fallback={
                  <div className="bh-fallback">
                    当前浏览器不支持三维场景，请使用支持 WebGL 的浏览器。
                  </div>
                }
              >
                <ambientLight intensity={1.15} />
                <hemisphereLight args={["#f9fff9", "#c2b8a8", 0.5]} />
                <directionalLight
                  position={[-3, 9, 7]}
                  intensity={2.6}
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                  shadow-camera-left={-7}
                  shadow-camera-right={7}
                  shadow-camera-top={7}
                  shadow-camera-bottom={-7}
                  shadow-normalBias={0.035}
                />
                <directionalLight
                  position={[5, 4, -4]}
                  intensity={1}
                  color="#d2f1e8"
                />
                <BoxHouseScene
                  progress={progress}
                  open={open}
                  onOpenChange={setOpen}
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
            aria-label="恢复默认视角"
            title="恢复默认视角"
            onClick={() => changeView("front")}
          >
            <ArrowCounterClockwise size={19} />
          </button>
        </div>
        <p className="bh-gesture" aria-live="polite">
          {reduced ? "已减少动态效果 · " : ""}点击上盖开合 · 拖动旋转 ·
          滚轮或双指缩放
          <br />
          悬停贴纸卷边 · 上盖贴纸可拖动摆放，自动避让窗户
        </p>
      </section>
      {panel && (
        <aside
          id="bh-controls"
          className="bh-controls"
          aria-label="箱屋建设节点"
        >
          <div className="bh-panel-heading">
            <div>
              <p>一间小屋的诞生</p>
              <h2>建设节点</h2>
            </div>
            <button
              className="bh-icon-button"
              aria-label="收起建设节点"
              onClick={() => setPanel(false)}
            >
              <X size={20} />
            </button>
          </div>
          <p className="bh-panel-note">分别选择箱体、家具与细节的完成阶段。</p>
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
                    {["未建造", "初步搭建", "主体成形", "已完成"][index]}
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
                    aria-label={`${module.name}建设阶段`}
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
            <button onClick={() => setProgress(allModules(0))}>全部归零</button>
            <button onClick={() => setProgress(allModules(1))}>
              完整小屋 <Sparkle size={15} />
            </button>
          </div>
          <details className="bh-options">
            <summary>
              观察设置 <CaretDown size={14} />
            </summary>
            <div className="bh-view-buttons">
              <button onClick={() => changeView("front")}>正面</button>
              <button onClick={() => changeView("side")}>侧面</button>
              <button onClick={() => changeView("back")}>背面</button>
              <button
                onClick={() => window.dispatchEvent(new Event(RESET_STICKERS))}
              >
                重置上盖贴纸
              </button>
            </div>
            <label>
              <input
                type="checkbox"
                checked={motion && !reduced}
                disabled={reduced}
                onChange={(e) => setMotion(e.target.checked)}
              />
              动态效果
            </label>
          </details>
        </aside>
      )}
    </main>
  );
}
