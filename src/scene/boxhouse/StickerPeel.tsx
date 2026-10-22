import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  CanvasTexture,
  DoubleSide,
  Group,
  Euler,
  type Mesh,
  Plane,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Texture,
} from "three";
import { stickerColorShader } from "./stickerColors";
import type { createPlacementConstraint, Point } from "./stickerPlacement";
import contours from "./assets/sticker-contours.json";
import { clamp, foldPoint, spring, stepSpring } from "./stickerPeelPhysics";
import type { Sticker } from "./CaseStickers";

// Three.js adapter of the supplied React Bits component. Shares the scene's GL
// context and depth buffer instead of creating 23 separate DOM WebGL canvases.
const vertex = `
varying vec2 vUv; varying vec3 vN; varying vec3 vPos;
void main() {
  vUv = uv; vN = normal; vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragment = `
${stickerColorShader}
uniform float uStickerId;
uniform sampler2D uImage; uniform vec3 uLight; uniform float uLift;
varying vec2 vUv; varying vec3 vN; varying vec3 vPos;
float hash(vec2 p) { vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z); }
void main() {
  vec4 art=texture2D(uImage,vUv); if(art.a<0.02) discard;
  art.rgb=stickerColor(art.rgb,uStickerId);
  bool front=vN.z>=0.0;
  vec3 n=normalize(front?vN:-vN);
  vec3 light=normalize(uLight-vPos);
  vec3 halfway=normalize(light+vec3(0.,0.,1.));
  float diffuse=max(dot(n,light),0.0),nh=max(dot(n,halfway),0.0);
  vec3 key=normalize(vec3(-.45,.6,.66));
  float shade=clamp(.5+.25*dot(n,key)/key.z+.25*n.z,.5,front?1.:1.08);
  float bend=smoothstep(0.001,0.025,max(0.,vPos.z-uLift));
  vec3 color=art.rgb;
  if(front) {
    // Flat print remains exactly the original color; light affects only the curl.
    vec3 gloss=art.rgb*(.86+.16*diffuse)+vec3(pow(nh,220.)*.4+pow(nh,24.)*.03)*.5;
    color=mix(art.rgb,gloss*shade,bend);
  } else {
    float grain=hash(floor(vUv*700.))*.06-.03;
    color=vec3(.66,.66,.69)*(.7+.3*diffuse+grain)*shade+vec3(pow(nh,24.)*.1);
  }
  float glare=pow(max(dot(n,normalize(key+vec3(0.,0.,1.))),0.),28.)*bend*.33;
  gl_FragColor=vec4(min(color+vec3(glare),vec3(1.)),art.a);
  #include <colorspace_fragment>
}`;
const shadowFragment = `
uniform sampler2D uImage; uniform float uOpacity;
varying vec2 vUv;
void main(){
  float a=texture2D(uImage,vUv).a*.4;
  a+=texture2D(uImage,vUv+vec2(.012,0.)).a*.15;
  a+=texture2D(uImage,vUv-vec2(.012,0.)).a*.15;
  a+=texture2D(uImage,vUv+vec2(0.,.012)).a*.15;
  a+=texture2D(uImage,vUv-vec2(0.,.012)).a*.15;
  if(a<.01)discard;
  gl_FragColor=vec4(0.,0.,0.,a*uOpacity);
}`;
type Capture = {
  setPointerCapture: (id: number) => void;
  releasePointerCapture: (id: number) => void;
};
export interface PeelHandle {
  move: (e: ThreeEvent<PointerEvent>) => void;
  down: (e: ThreeEvent<PointerEvent>) => void;
  leave: () => void;
  up: (e: ThreeEvent<PointerEvent>) => void;
}
export function StickerPeel({
  sticker,
  texture,
  hitGeometry,
  handle,
  initialPoint,
  initialPress,
  motionEnabled,
  ready,
  onRest,
  placement,
  onPlace,
}: {
  sticker: Sticker;
  texture: Texture;
  hitGeometry: BufferGeometry;
  handle: React.RefObject<PeelHandle | null>;
  initialPoint: Vector3;
  initialPress?: ThreeEvent<PointerEvent>;
  motionEnabled: boolean;
  ready: () => boolean;
  onRest: () => void;
  placement?: ReturnType<typeof createPlacementConstraint>;
  onPlace?: (at: Point) => void;
}) {
  const root = useRef<Group>(null);
  const hitMesh = useRef<Mesh>(null);
  const rotation = useMemo(
    () => new Euler(...sticker.rotation),
    [sticker.rotation],
  );
  const placementRef = useRef(onPlace);
  placementRef.current = onPlace;
  const { invalidate, gl, controls } = useThree();
  const item = contours[sticker.id];
  const [x0, y0, x1, y1] = item.bounds;
  const scale = Math.min(
    sticker.size[0] / (x1 - x0),
    sticker.size[1] / (y1 - y0),
  );
  const width = (x1 - x0) * scale,
    height = (y1 - y0) * scale;
  const state = useRef({
    hover: true,
    press: false,
    dragging: false,
    id: -1,
    capture: null as Capture | null,
    local: new Vector2(),
    origin: new Vector2(),
    pointer: new Vector2(),
    previous: new Vector2(),
    dragStart: new Vector2(),
    landing: new Vector2(),
    speed: new Vector2(),
    peel: spring(),
    lift: spring(),
    swing: spring(),
    x: spring(),
    y: spring(),
    dir: Math.PI / 2,
    controlsEnabled: true,
    initialized: false,
    done: false,
  });
  const model = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = x1 - x0;
    canvas.height = y1 - y0;
    const ctx = canvas.getContext("2d")!;
    ctx.beginPath();
    item.contours.forEach((points) => {
      points.forEach(([x, y], i) =>
        i ? ctx.lineTo(x - x0, y - y0) : ctx.moveTo(x - x0, y - y0),
      );
      ctx.closePath();
    });
    ctx.clip();
    ctx.drawImage(texture.image as CanvasImageSource, -x0, -y0);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    const geometry = new PlaneGeometry(width, height, 36, 36);
    const shadow = geometry.clone();
    const original = Float32Array.from(geometry.attributes.position.array);
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uImage: { value: map },
        uStickerId: { value: sticker.id },
        uLight: {
          value: new Vector3(-width * 0.45, height * 0.9, width * 1.3),
        },
        uLift: { value: 0 },
      },
      side: DoubleSide,
      transparent: true,
      depthWrite: true,
      toneMapped: false,
      forceSinglePass: true,
    });
    const shadowMaterial = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: shadowFragment,
      uniforms: { uImage: { value: map }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const boundary = item.contours.flatMap((points) =>
      points.map(([x, y]) => [
        (x - (x0 + x1) / 2) * scale,
        ((y0 + y1) / 2 - y) * scale,
      ]),
    );
    return {
      map,
      geometry,
      shadow,
      original,
      material,
      shadowMaterial,
      boundary,
    };
  }, [item, texture, width, height, scale, x0, x1, y0, y1]);
  const math = useMemo(
    () => ({
      plane: new Plane(),
      normal: new Vector3(),
      point: new Vector3(),
      hit: new Vector3(),
    }),
    [],
  );
  const restoreControls = () => {
    const s = state.current;
    if (s.press && controls)
      (controls as unknown as { enabled: boolean }).enabled = s.controlsEnabled;
    s.press = false;
    s.dragging = false;
    try {
      s.capture?.releasePointerCapture(s.id);
    } catch {
      /* capture may already be cancelled */
    }
    s.capture = null;
    gl.domElement.style.cursor = "";
  };
  function localPoint(e: ThreeEvent<PointerEvent>) {
    if (!root.current) return null;
    root.current.updateWorldMatrix(true, false);
    math.normal.set(0, 0, 1).transformDirection(root.current.matrixWorld);
    math.point.set(0, 0, 0).applyMatrix4(root.current.matrixWorld);
    math.plane.setFromNormalAndCoplanarPoint(math.normal, math.point);
    if (!e.ray.intersectPlane(math.plane, math.hit)) return null;
    root.current.worldToLocal(math.hit);
    return math.hit;
  }
  const move = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = state.current,
      p = localPoint(e);
    if (!p || (s.press && e.pointerId !== s.id)) return;
    s.local.set(p.x, p.y);
    s.hover = true;
    if (s.press) {
      s.pointer.copy(s.local);
      if (s.pointer.distanceTo(s.origin) > width * 0.015) s.dragging = true;
    }
    gl.domElement.style.cursor = s.press ? "grabbing" : "grab";
    invalidate();
  };
  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.button !== 0 || !ready() || state.current.press) return;
    move(e);
    const s = state.current;
    s.press = true;
    s.id = e.pointerId;
    s.origin.copy(s.local);
    s.pointer.copy(s.local);
    s.previous.copy(s.local);
    s.dragStart.set(s.x.value, s.y.value);
    s.speed.set(0, 0);
    s.capture = e.target as unknown as Capture;
    s.capture.setPointerCapture(e.pointerId);
    if (controls) {
      const c = controls as unknown as { enabled: boolean };
      s.controlsEnabled = c.enabled;
      c.enabled = false;
    }
    gl.domElement.style.cursor = "grabbing";
    invalidate();
  };
  const leave = () => {
    if (!state.current.press) {
      state.current.hover = false;
      gl.domElement.style.cursor = "";
      invalidate();
    }
  };
  const saveLanding = () => {
    const s = state.current;
    if (placement && s.dragging) {
      const p = new Vector3(s.landing.x, s.landing.y, 0).applyEuler(rotation);
      placementRef.current?.([sticker.at[0] + p.x, sticker.at[2] + p.z]);
    }
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = state.current;
    if (e.pointerId !== s.id) return;
    if (s.dragging && motionEnabled && !placement) {
      s.x.velocity = clamp(s.speed.x, -width * 3, width * 3);
      s.y.velocity = clamp(s.speed.y, -width * 3, width * 3);
    }
    saveLanding();
    restoreControls();
    s.hover = false;
    invalidate();
  };
  useEffect(() => {
    handle.current = { move, down, leave, up };
    if (initialPress) down(initialPress);
    const cancel = () => {
      saveLanding();
      restoreControls();
      state.current.hover = false;
      invalidate();
    };
    window.addEventListener("blur", cancel);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("visibilitychange", cancel);
    invalidate();
    return () => {
      handle.current = null;
      restoreControls();
      window.removeEventListener("blur", cancel);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("visibilitychange", cancel);
      model.geometry.dispose();
      model.shadow.dispose();
      model.material.dispose();
      model.shadowMaterial.dispose();
      model.map.dispose();
    };
  }, [model, handle, controls, gl, invalidate]);
  useFrame((_, delta) => {
    const s = state.current;
    if (s.done) return;
    if (root.current)
      root.current.userData.peel = {
        amount: s.peel.value,
        dragging: s.dragging,
        offset: [s.x.value, s.y.value],
        swing: s.swing.value,
      };
    if (!s.initialized && root.current) {
      root.current.updateWorldMatrix(true, false);
      const p = root.current.worldToLocal(initialPoint.clone());
      s.local.set(p.x, p.y);
      s.initialized = true;
    }
    if (!ready()) {
      saveLanding();
      restoreControls();
      s.hover = false;
    }
    const dt = Math.min(delta, 1 / 30),
      steps = Math.max(1, Math.ceil(dt / (1 / 120))),
      h = dt / steps;
    const peelTarget = s.press ? 0.4 : s.hover ? 0.25 : 0;
    if (s.dragging) {
      const vx = (s.pointer.x - s.previous.x) / Math.max(dt, 0.001),
        vy = (s.pointer.y - s.previous.y) / Math.max(dt, 0.001);
      const blend = 1 - Math.exp(-dt / 0.045),
        ax = ((vx - s.speed.x) * blend) / Math.max(dt, 0.001),
        ay = ((vy - s.speed.y) * blend) / Math.max(dt, 0.001);
      s.speed.lerp(new Vector2(vx, vy), blend);
      s.previous.copy(s.pointer);
      const inertia =
        (width * width + height * height) / 12 + s.origin.lengthSq();
      const torque =
        (-s.origin.x * -clamp(ay, -width * 120, width * 120) +
          s.origin.y * -clamp(ax, -width * 120, width * 120)) /
        inertia;
      s.swing.velocity += torque * 1.1 * dt;
    }
    const limit = Math.min(width, height) * 0.24;
    let tx = s.dragging ? clamp(s.pointer.x - s.origin.x, -limit, limit) : 0,
      ty = s.dragging ? clamp(s.pointer.y - s.origin.y, -limit, limit) : 0;
    if (placement) {
      if (s.dragging) {
        const desired = new Vector3(
          s.pointer.x - s.origin.x + s.dragStart.x,
          s.pointer.y - s.origin.y + s.dragStart.y,
          0,
        ).applyEuler(rotation);
        const previous = new Vector3(s.landing.x, s.landing.y, 0).applyEuler(
          rotation,
        );
        const at = placement.move(
          [sticker.at[0] + previous.x, sticker.at[2] + previous.z],
          [sticker.at[0] + desired.x, sticker.at[2] + desired.z],
        );
        const local = new Vector3(
          at[0] - sticker.at[0],
          0,
          at[1] - sticker.at[2],
        ).applyQuaternion(root.current!.quaternion.clone().invert());
        s.landing.set(local.x, local.y);
      }
      tx = s.landing.x;
      ty = s.landing.y;
      // Position follows the legal surface point exactly; curl/lift keep their springs.
      s.x.value = tx;
      s.y.value = ty;
      s.x.velocity = 0;
      s.y.velocity = 0;
      hitMesh.current?.position.set(tx, ty, 0);
    }
    for (let i = 0; i < steps; i++) {
      stepSpring(
        s.peel,
        peelTarget,
        s.press || s.hover ? 3 : 3.6,
        s.press || s.hover ? 0.7 : 0.62,
        h,
      );
      stepSpring(s.lift, s.dragging ? 1 : 0, 3.2, 0.55, h);
      stepSpring(
        s.swing,
        0,
        s.dragging ? 1.5 : 1.4,
        s.dragging ? 0.45 : 0.32,
        h,
      );
      stepSpring(s.x, tx, s.dragging ? 8 : 3.2, 0.62, h);
      stepSpring(s.y, ty, s.dragging ? 8 : 3.2, 0.62, h);
    }
    if (!motionEnabled) {
      s.peel.value = peelTarget;
      s.lift.value = 0;
      s.swing.value = 0;
      s.x.value = tx;
      s.y.value = ty;
      for (const k of [s.peel, s.lift, s.swing, s.x, s.y]) k.velocity = 0;
    }
    s.swing.value = clamp(s.swing.value, -1.2, 1.2);
    const grip = s.press ? s.origin : s.local;
    let directionError = 0;
    if (grip.length() > Math.min(width, height) * 0.12) {
      const aim = Math.atan2(-grip.y, -grip.x);
      directionError = Math.atan2(Math.sin(aim - s.dir), Math.cos(aim - s.dir));
      s.dir += directionError * (motionEnabled ? 1 - Math.exp(-dt / 0.12) : 1);
    }
    const dx = Math.cos(s.dir),
      dy = Math.sin(s.dir);
    let start = Infinity,
      end = -Infinity;
    for (const [x, y] of model.boundary) {
      const v = x * dx + y * dy;
      start = Math.min(start, v);
      end = Math.max(end, v);
    }
    const fold = start + clamp(s.peel.value, 0, 1) * (end - start),
      radius = width * 0.06;
    const lift = Math.max(0, s.lift.value) * width * 0.13,
      grow = 1 + 0.07 * Math.max(0, s.lift.value);
    const c = Math.cos(s.swing.value),
      sn = Math.sin(s.swing.value),
      pos = model.geometry.attributes.position,
      norm = model.geometry.attributes.normal,
      shadow = model.shadow.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [px, py, z, nx, ny, nz] = foldPoint(
        model.original[i * 3],
        model.original[i * 3 + 1],
        dx,
        dy,
        fold,
        radius,
      );
      const x = (c * px - sn * py) * grow + s.x.value,
        y = (sn * px + c * py) * grow + s.y.value,
        heightZ = z * grow + lift;
      pos.setXYZ(i, x, y, heightZ);
      norm.setXYZ(i, c * nx - sn * ny, sn * nx + c * ny, nz);
      shadow.setXYZ(i, x + heightZ * 0.28, y - heightZ * 0.55, -0.001);
    }
    pos.needsUpdate = true;
    norm.needsUpdate = true;
    shadow.needsUpdate = true;
    model.material.uniforms.uLift.value = lift;
    model.material.uniforms.uLight.value.set(s.local.x, s.local.y, width * 1.3);
    model.shadowMaterial.uniforms.uOpacity.value =
      0.3 * Math.min(1, Math.max(s.peel.value, s.lift.value) * 5);
    const moving =
      s.press ||
      (motionEnabled && Math.abs(directionError) > 0.002) ||
      [s.peel, s.lift, s.swing, s.x, s.y].some(
        (v) => Math.abs(v.velocity) > 0.0005,
      ) ||
      Math.abs(s.peel.value - peelTarget) > 0.0005;
    if (moving) invalidate();
    if (!s.hover && !s.press && !moving) {
      s.done = true;
      onRest();
    }
  });
  return (
    <group
      ref={root}
      position={sticker.at}
      rotation={sticker.rotation}
      name={`sticker-peel-${item.id}`}
    >
      <mesh
        geometry={model.shadow}
        material={model.shadowMaterial}
        raycast={() => null}
        frustumCulled={false}
      />
      <mesh
        geometry={model.geometry}
        material={model.material}
        raycast={() => null}
        frustumCulled={false}
      />
      <mesh
        ref={hitMesh}
        geometry={hitGeometry}
        onPointerMove={move}
        onPointerOver={move}
        onPointerOut={leave}
        onPointerDown={down}
        onPointerUp={up}
        onClick={(e) => e.stopPropagation()}
      >
        <meshBasicMaterial
          transparent
          opacity={0}
          colorWrite={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
