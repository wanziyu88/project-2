import type { MutableRefObject } from "react";
import type { ProximityValues } from "./ForestProximity";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, OrthographicCamera, Plane, Raycaster, Vector2, Vector3, type Group } from "three";
import {
  plotCenter,
  type ForestBounds,
  type ForestMemory,
} from "./forestState";
import { plotModelBounds, plotTreeBounds } from "./forestAssets";
import { MAP_HEIGHT } from "./forestMapLayout";
import {
  copyPose,
  interpolatePose,
  overviewPose,
  type ForestPose,
} from "./forestPresentation";
export type ForestView = ForestPose & {
  origin: [number, number];
  bounds: ForestBounds;
  anchor: [number, number] | null;
  mode: "overview" | "entering" | "detail" | "leaving";
};
export type CameraCommand = {
  serial: number;
  type: "home" | "focus";
  point?: [number, number];
};
export type ForestTreeHover = { id: string; x: number; y: number };
export type ForestPetInteraction = { body: Group; react: () => void };
export const INITIAL_VIEW: ForestView = {
  ...overviewPose([0.5, 0.5]),
  origin: [0, 0],
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  anchor: null,
  mode: "overview",
};
export function ForestCamera({
  proximityValues,
  command,
  home,
  selected,
  visible,
  onView,
  onSelect,
  onHover,
  onTreeHover,
  petInteraction,
  onPetInteraction,
  wheelZoom = false,
  motion = true,
}: {
  proximityValues?: MutableRefObject<ProximityValues>;
  command: CameraCommand;
  home: [number, number];
  selected: ForestMemory | null;
  visible: ForestMemory[];
  onView: (v: ForestView) => void;
  onSelect: (id: string | null, anchor?: [number, number]) => void;
  onHover: (id: string | null) => void;
  onTreeHover?: (hover: ForestTreeHover | null) => void;
  petInteraction?: MutableRefObject<ForestPetInteraction | null>;
  onPetInteraction?: () => void;
  wheelZoom?: boolean;
  motion?: boolean;
}) {
  const { camera: raw, gl, size, invalidate } = useThree(),
    camera = raw as OrthographicCamera;
  const pose = useRef(overviewPose(home, size.width < 650)),
    origin = useRef<[number, number]>([0, 0]);
  const snapshot = useRef<ForestPose | null>(null),
    mode = useRef<ForestView["mode"]>("overview");
  const transition = useRef<{
    from: ForestPose;
    to: ForestPose;
    elapsed: number;
    duration: number;
    end: ForestView["mode"];
  } | null>(null);
  const live = useRef({
    visible,
    selected,
    onView,
    onSelect,
    onHover,
    onTreeHover,
    onPetInteraction,
    wheelZoom,
    motion,
    home,
  });
  live.current = { visible, selected, onView, onSelect, onHover, onTreeHover, onPetInteraction, wheelZoom, motion, home };
  const publish = useRef<() => void>(() => {}),
    lastEmit = useRef(0);
  function begin(target: ForestPose, end: ForestView["mode"]) {
    mode.current = end === "detail" ? "entering" : "leaving";
    transition.current = {
      from: copyPose(pose.current),
      to: target,
      elapsed: 0,
      duration: end === "detail" ? 0.8 : 0.55,
      end,
    };
    invalidate();
  }
  useFrame((_, dt) => {
    const t = transition.current;
    if (!t) return;
    t.elapsed = live.current.motion
      ? t.elapsed + Math.min(dt, 0.05)
      : t.duration;
    pose.current = interpolatePose(t.from, t.to, t.elapsed / t.duration);
    if (t.elapsed >= t.duration) {
      pose.current = copyPose(t.to);
      mode.current = t.end;
      transition.current = null;
    }
    lastEmit.current += dt;
    publish.current();
  }, -3);
  useEffect(() => {
    const canvas = gl.domElement,
      ray = new Raycaster(),
      plane = new Plane(new Vector3(0, 1, 0), 0);
    function ground(x: number, y: number) {
      ray.setFromCamera(
        new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2),
        camera,
      );
      return ray.ray.intersectPlane(plane, new Vector3());
    }
    function update() {
      const p = pose.current;
      origin.current = [
        Math.floor(p.center[0] / 64) * 64,
        Math.floor(p.center[1] / 64) * 64,
      ];
      const x = p.center[0] - origin.current[0],
        z = p.center[1] - origin.current[1],
        distance = 42;
      camera.left = -size.width / 2;
      camera.right = size.width / 2;
      camera.top = size.height / 2;
      camera.bottom = -size.height / 2;
      camera.zoom = size.width / p.width;
      camera.near = 0.1;
      camera.far = 200;
      camera.position.set(
        x + Math.sin(p.yaw) * Math.cos(p.elevation) * distance,
        p.targetY + Math.sin(p.elevation) * distance,
        z + Math.cos(p.yaw) * Math.cos(p.elevation) * distance,
      );
      camera.lookAt(x, p.targetY, z);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (transition.current && lastEmit.current < 1 / 30) return;
      lastEmit.current = 0;
      const corners = [
        [0, 0],
        [size.width, 0],
        [0, size.height],
        [size.width, size.height],
      ]
        .map(([a, b]) => ground(a, b))
        .filter((v): v is Vector3 => !!v);
      live.current.onView({
        ...copyPose(p),
        origin: [...origin.current],
        anchor: null,
        mode: mode.current,
        bounds: {
          minX: Math.min(...corners.map((v) => v.x)) + origin.current[0] - 5,
          maxX: Math.max(...corners.map((v) => v.x)) + origin.current[0] + 5,
          minZ: Math.min(...corners.map((v) => v.z)) + origin.current[1] - 5,
          maxZ: Math.max(...corners.map((v) => v.z)) + origin.current[1] + 5,
        },
      });
      invalidate();
    }
    publish.current = update;
    const narrow = size.width < 650,
      normal = overviewPose(live.current.home, narrow);
    if (snapshot.current) snapshot.current.width = normal.width;
    else pose.current.width = normal.width;
    const coords = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pointers = new Map<
      number,
      { x: number; y: number; startX: number; startY: number }
    >();
    let moved = false,
      multi = false,
      lastHover = 0;
    let pressedPet: ForestPetInteraction | null = null;
    function hitPet(x: number, y: number) {
      const pet = petInteraction?.current;
      if (mode.current !== "overview" || !pet?.body.parent?.visible) return null;
      ray.setFromCamera(
        new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2),
        camera,
      );
      return ray.intersectObject(pet.body, true).length ? pet : null;
    }
    function hit(x: number, y: number, treeOnly = false) {
      ray.setFromCamera(
        new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2),
        camera,
      );
      let nearest = Infinity,
        id: string | null = null;
      for (const r of live.current.visible) {
        const [cx, cz] = plotCenter(r);
        const bounds = treeOnly ? plotTreeBounds(r) : plotModelBounds(r);
        if (bounds.isEmpty()) continue;
        const b = bounds.clone();
        const scale = proximityValues?.current.get(r.id)?.scale ?? 1;
        b.min.multiplyScalar(scale);
        b.max.multiplyScalar(scale);
        b.translate(
          new Vector3(cx - origin.current[0], treeOnly ? MAP_HEIGHT * (1 - scale) : 0, cz - origin.current[1]),
        );
        const pt = ray.ray.intersectBox(b, new Vector3());
        if (pt) {
          const d = pt.distanceToSquared(ray.ray.origin);
          if (d < nearest) {
            nearest = d;
            id = r.id;
          }
        }
      }
      return id;
    }
    function down(e: PointerEvent) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      live.current.onTreeHover?.(null);
      const p = coords(e);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { ...p, startX: p.x, startY: p.y });
      if (pointers.size === 1) {
        pressedPet = hitPet(p.x, p.y);
        moved = false;
        multi = false;
      } else multi = true;
      canvas.style.cursor =
        mode.current === "overview" ? "grabbing" : "pointer";
    }
    function move(e: PointerEvent) {
      const p = coords(e),
        prev = pointers.get(e.pointerId);
      if (!prev) {
        if (performance.now() - lastHover > 65) {
          const id = hit(p.x, p.y);
          live.current.onHover(id);
          if (live.current.onTreeHover && mode.current === "overview" && e.pointerType === "mouse") {
            const tree = hit(p.x, p.y, true);
            live.current.onTreeHover(tree ? { id: tree, x: p.x, y: p.y } : null);
          }
          canvas.style.cursor = id || hitPet(p.x, p.y) ? "pointer" : "grab";
          lastHover = performance.now();
        }
        return;
      }
      if (Math.hypot(p.x - prev.startX, p.y - prev.startY) > 6) moved = true;
      if (pointers.size === 1 && !multi && mode.current === "overview") {
        const a = ground(prev.x, prev.y),
          b = ground(p.x, p.y);
        if (a && b) {
          pose.current.center[0] += a.x - b.x;
          pose.current.center[1] += a.z - b.z;
          update();
        }
      }
      pointers.set(e.pointerId, { ...prev, ...p });
    }
    function up(e: PointerEvent) {
      const existed = pointers.has(e.pointerId);
      pointers.delete(e.pointerId);
      if (existed && !moved && !multi && e.type === "pointerup") {
        const p = coords(e);
        if (pressedPet && pressedPet === petInteraction?.current && pressedPet.body.parent?.visible) {
          pressedPet.react();
          live.current.onPetInteraction?.();
        } else {
          const picked = hit(p.x, p.y);
          const hint = canvas.closest(".forest-preview")?.querySelector<HTMLButtonElement>(".forest-hint-text");
          const rect = hint?.getBoundingClientRect();
          if (!picked && rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) hint?.click();
          else live.current.onSelect(picked, [p.x, p.y]);
        }
      }
      if (canvas.hasPointerCapture(e.pointerId))
        canvas.releasePointerCapture(e.pointerId);
      if (!pointers.size) {
        canvas.style.cursor = "grab";
        pressedPet = null;
      }
    }
    function leave() {
      if (!pointers.size) live.current.onHover(null);
      live.current.onTreeHover?.(null);
    }
    function cancel() {
      pointers.clear();
      moved = true;
      multi = true;
      live.current.onHover(null);
      live.current.onTreeHover?.(null);
      if (transition.current) {
        pose.current = copyPose(transition.current.to);
        mode.current = transition.current.end;
        transition.current = null;
        update();
      }
    }
    function zoom(factor: number, x: number, y: number) {
      if (!live.current.wheelZoom || mode.current !== "overview" || pointers.size) return;
      const p = pose.current;
      const baseWidth = overviewPose(live.current.home, narrow).width;
      const width = MathUtils.clamp(p.width * factor, baseWidth * .45, baseWidth * 1.8);
      if (width === p.width) return;
      const anchor = ground(x, y);
      if (anchor) {
        const shift = 1 - width / p.width;
        p.center[0] += (anchor.x + origin.current[0] - p.center[0]) * shift;
        p.center[1] += (anchor.z + origin.current[1] - p.center[1]) * shift;
      }
      p.width = width;
      live.current.onHover(null);
      live.current.onTreeHover?.(null);
      canvas.style.cursor = "grab";
      update();
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.height : 1;
      const delta = MathUtils.clamp(e.deltaY * unit, -160, 160);
      const { x, y } = coords(e);
      zoom(Math.exp(delta * .002), x, y);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Home") {
        snapshot.current = null;
        transition.current = null;
        mode.current = "overview";
        pose.current = overviewPose(live.current.home, narrow);
        live.current.onSelect(null);
        update();
        e.preventDefault();
        return;
      }
      if (["+", "=", "-"].includes(e.key)) {
        zoom(e.key === "-" ? 1.15 : 1 / 1.15, size.width / 2, size.height / 2);
        e.preventDefault();
        return;
      }
      const delta: Record<string, [number, number]> = {
        ArrowLeft: [-0.45, 0.45],
        ArrowRight: [0.45, -0.45],
        ArrowUp: [-0.45, -0.45],
        ArrowDown: [0.45, 0.45],
      };
      if (delta[e.key] && mode.current === "overview") {
        pose.current.center[0] += delta[e.key][0];
        pose.current.center[1] += delta[e.key][1];
        update();
        e.preventDefault();
      }
    }
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      wheelZoom
        ? "Forest scene. Drag or use the arrow keys to pan. Scroll or press plus or minus to zoom. Select a plot for details. Press Home to reset."
        : "Forest scene. Drag or use the arrow keys to pan. Select a plot for details. Press Home to reset.",
    );
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("keydown", key);
    window.addEventListener("blur", cancel);
    update();
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("keydown", key);
      window.removeEventListener("blur", cancel);
    };
  }, [camera, gl, size.width, size.height, invalidate, wheelZoom, petInteraction]);
  useEffect(() => {
    if (selected) {
      if (!snapshot.current) snapshot.current = copyPose(pose.current);
      const [cx, cz] = plotCenter(selected),
        box = plotModelBounds(selected),
        height = box.max.y,
        normal = snapshot.current;
      const narrow = size.width <= 650;
      const availableW = narrow ? size.width - 32 : size.width - 390;
      const availableH = narrow
        ? Math.max(150, size.height * 0.5 - 150)
        : size.height - 150;
      const span = box.max.x - box.min.x + (box.max.z - box.min.z);
      const width = Math.max(
        (wheelZoom ? overviewPose(home, narrow).width : normal.width) / 1.5,
        ((height + 0.35) * size.width) / availableH,
        ((span + 0.3) * size.width) / Math.max(160, availableW),
      );
      const yaw = Math.PI / 4 - Math.PI / 15;
      const shift = narrow ? 0 : (width * 175) / size.width;
      begin(
        {
          center: [cx + shift * Math.cos(yaw), cz - shift * Math.sin(yaw)],
          width,
          yaw,
          elevation: (Math.PI * 27) / 180,
          targetY:
            height * 0.48 -
            (narrow ? ((width * size.height) / size.width) * 0.28 : 0),
        },
        "detail",
      );
    } else if (snapshot.current) {
      const target = copyPose(snapshot.current);
      snapshot.current = null;
      begin(target, "overview");
    }
  }, [selected?.id, selected?.impact, size.width, size.height]);
  useEffect(() => {
    snapshot.current = null;
    transition.current = null;
    mode.current = "overview";
    pose.current = overviewPose(command.point ?? home, size.width < 650);
    live.current.onSelect(null);
    publish.current();
  }, [command.serial]);
  return null;
}
