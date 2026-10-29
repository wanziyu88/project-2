import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import {
  Box3,
  OrthographicCamera,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import {
  plotCenter,
  type ForestBounds,
  type ForestMemory,
} from "./forestState";

export type ForestView = {
  origin: [number, number];
  center: [number, number];
  width: number;
  bounds: ForestBounds;
  anchor: [number, number] | null;
};
export type CameraCommand = {
  serial: number;
  type: "home" | "focus" | "zoomIn" | "zoomOut";
  point?: [number, number];
};
export const INITIAL_VIEW: ForestView = {
  origin: [0, 0],
  center: [0, 0],
  width: 13,
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  anchor: null,
};
export function ForestCamera({
  command,
  home,
  selected,
  visible,
  onView,
  onSelect,
  onHover,
}: {
  command: CameraCommand;
  home: [number, number];
  selected: ForestMemory | null;
  visible: ForestMemory[];
  onView: (v: ForestView) => void;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
}) {
  const { camera: rawCamera, gl, size, invalidate } = useThree();
  const camera = rawCamera as OrthographicCamera;
  const center = useRef<[number, number]>(home),
    origin = useRef<[number, number]>([0, 0]),
    width = useRef(13),
    initialized = useRef(false);
  const recordsRef = useRef(visible),
    selectedRef = useRef(selected),
    handlers = useRef({ onView, onSelect, onHover });
  recordsRef.current = visible;
  selectedRef.current = selected;
  handlers.current = { onView, onSelect, onHover };
  const updateRef = useRef<() => void>(() => {});
  const zoomRef = useRef<(factor: number, x?: number, y?: number) => void>(
    () => {},
  );
  useEffect(() => {
    const canvas = gl.domElement,
      plane = new Plane(new Vector3(0, 1, 0), 0),
      ray = new Raycaster();
    const minWidth = size.width < 650 ? 4 : 6,
      maxWidth = size.width < 650 ? 14 : 24;
    if (!initialized.current) {
      width.current = size.width < 650 ? 8 : 13;
      initialized.current = true;
    }
    width.current = Math.max(minWidth, Math.min(maxWidth, width.current));
    function ground(x: number, y: number) {
      ray.setFromCamera(
        new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2),
        camera,
      );
      return ray.ray.intersectPlane(plane, new Vector3());
    }
    function update() {
      origin.current = [
        Math.floor(center.current[0] / 64) * 64,
        Math.floor(center.current[1] / 64) * 64,
      ];
      const x = center.current[0] - origin.current[0],
        z = center.current[1] - origin.current[1];
      camera.left = -size.width / 2;
      camera.right = size.width / 2;
      camera.top = size.height / 2;
      camera.bottom = -size.height / 2;
      camera.zoom = size.width / width.current;
      camera.near = 0.1;
      camera.far = 180;
      camera.position.set(x + 24, 24.45, z + 24);
      camera.lookAt(x, 0.45, z);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const corners = [
        [0, 0],
        [size.width, 0],
        [0, size.height],
        [size.width, size.height],
      ].map(([px, py]) => ground(px, py)!);
      let anchor: [number, number] | null = null;
      if (selectedRef.current) {
        const [sx, sz] = plotCenter(selectedRef.current);
        const pos = new Vector3(
          sx - origin.current[0],
          selectedRef.current.plot.height + 0.5,
          sz - origin.current[1],
        ).project(camera);
        anchor = [
          ((pos.x + 1) * size.width) / 2,
          ((1 - pos.y) * size.height) / 2,
        ];
      }
      handlers.current.onView({
        origin: [...origin.current],
        center: [...center.current],
        width: width.current,
        anchor,
        bounds: {
          minX: Math.min(...corners.map((v) => v.x)) + origin.current[0],
          maxX: Math.max(...corners.map((v) => v.x)) + origin.current[0],
          minZ: Math.min(...corners.map((v) => v.z)) + origin.current[1],
          maxZ: Math.max(...corners.map((v) => v.z)) + origin.current[1],
        },
      });
      invalidate();
    }
    updateRef.current = update;
    function zoom(factor: number, x = size.width / 2, y = size.height / 2) {
      const before = ground(x, y);
      if (!before) return;
      const beforeWorld = before
        .clone()
        .add(new Vector3(origin.current[0], 0, origin.current[1]));
      width.current = Math.max(
        minWidth,
        Math.min(maxWidth, width.current * factor),
      );
      camera.zoom = size.width / width.current;
      camera.updateProjectionMatrix();
      const after = ground(x, y);
      if (after) {
        center.current[0] += beforeWorld.x - after.x - origin.current[0];
        center.current[1] += beforeWorld.z - after.z - origin.current[1];
      }
      update();
    }
    zoomRef.current = zoom;
    const pointers = new Map<
      number,
      { x: number; y: number; startX: number; startY: number }
    >();
    let moved = false,
      pinched = false,
      pinchDistance = 0,
      lastHover = 0;
    const coords = (e: PointerEvent | WheelEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    function hit(x: number, y: number) {
      ray.setFromCamera(
        new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2),
        camera,
      );
      let nearest = Infinity,
        id: string | null = null;
      for (const r of recordsRef.current) {
        const p = r.plot;
        const o = origin.current;
        const bound = new Box3(
          new Vector3(p.x - o[0] + 0.04, 0, p.z - o[1] + 0.04),
          new Vector3(
            p.x + p.w - o[0] - 0.04,
            p.height + (r.recipe.tree === "ancient" ? 2 : 1.3),
            p.z + p.d - o[1] - 0.04,
          ),
        );
        const point = ray.ray.intersectBox(bound, new Vector3());
        if (point) {
          const d = point.distanceToSquared(ray.ray.origin);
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
      const p = coords(e);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { ...p, startX: p.x, startY: p.y });
      if (pointers.size === 1) {
        moved = false;
        pinched = false;
      }
      if (pointers.size >= 2) {
        pinched = true;
        const [a, b] = [...pointers.values()];
        pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      }
      canvas.style.cursor = "grabbing";
    }
    function move(e: PointerEvent) {
      const p = coords(e),
        prev = pointers.get(e.pointerId);
      if (!prev) {
        if (performance.now() - lastHover > 65) {
          const id = hit(p.x, p.y);
          handlers.current.onHover(id);
          canvas.style.cursor = id ? "pointer" : "grab";
          lastHover = performance.now();
        }
        return;
      }
      if (Math.hypot(p.x - prev.startX, p.y - prev.startY) > 6) moved = true;
      if (pointers.size === 1) {
        const a = ground(prev.x, prev.y),
          b = ground(p.x, p.y);
        if (a && b) {
          center.current[0] += a.x - b.x;
          center.current[1] += a.z - b.z;
          update();
        }
      }
      pointers.set(e.pointerId, { ...prev, ...p });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()],
          distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > 2 && pinchDistance > 2)
          zoom(pinchDistance / distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinchDistance = distance;
      }
    }
    function up(e: PointerEvent) {
      const existed = pointers.has(e.pointerId);
      pointers.delete(e.pointerId);
      if (existed && !moved && !pinched && e.type === "pointerup") {
        const p = coords(e);
        handlers.current.onSelect(hit(p.x, p.y));
      }
      if (canvas.hasPointerCapture(e.pointerId))
        canvas.releasePointerCapture(e.pointerId);
      if (!pointers.size) canvas.style.cursor = "grab";
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const p = coords(e);
      zoom(
        Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0025),
        p.x,
        p.y,
      );
    }
    function leave() {
      if (!pointers.size) handlers.current.onHover(null);
    }
    function cancel() {
      pointers.clear();
      moved = true;
      pinched = true;
      canvas.style.cursor = "grab";
      handlers.current.onHover(null);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Home") {
        center.current = [...home];
        update();
        e.preventDefault();
      }
      if (e.key === "+" || e.key === "=") {
        zoom(0.85);
        e.preventDefault();
      }
      if (e.key === "-") {
        zoom(1.18);
        e.preventDefault();
      }
      const deltas: Record<string, [number, number]> = {
        ArrowLeft: [-0.45, 0.45],
        ArrowRight: [0.45, -0.45],
        ArrowUp: [-0.45, -0.45],
        ArrowDown: [0.45, 0.45],
      };
      if (deltas[e.key]) {
        const [dx, dz] = deltas[e.key];
        center.current[0] += dx;
        center.current[1] += dz;
        update();
        e.preventDefault();
      }
    }
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "森林画布，可拖动平移，滚轮缩放；键盘方向键平移，Home 回到起点",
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
  }, [camera, gl, size.width, size.height, invalidate]);
  useEffect(() => {
    if (command.type === "zoomIn") zoomRef.current(0.82);
    else if (command.type === "zoomOut") zoomRef.current(1.22);
    else {
      center.current = [...(command.point ?? home)];
      updateRef.current();
    }
  }, [command]);
  useEffect(() => {
    updateRef.current();
  }, [selected]);
  return null;
}
