import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useThree } from "@react-three/fiber";
import { Mesh, Raycaster, Vector2 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { ellipseDistance, terrainHeight, WATER_CONTACT_GAP } from "./habitat";
import { WaterStrokeSampler, type WaterStroke } from "./waterDynamics";

export type GestureMode = "idle" | "water" | "rotate" | "pinch";
export class GestureSession {
  mode: GestureMode = "idle";
  pointers = new Set<number>();
  begin(id: number, water: boolean) {
    this.pointers.add(id);
    this.mode = this.pointers.size > 1 ? "pinch" : water ? "water" : "rotate";
  }
  end(id: number) {
    this.pointers.delete(id);
    if (!this.pointers.size) this.mode = "idle";
  }
  cancel() {
    this.pointers.clear();
    this.mode = "idle";
  }
}
type WaterBinding = {
  mesh: Mesh | null;
  pulse: ((stroke: WaterStroke) => void) | null;
};
const Context = createContext<WaterBinding>({ mesh: null, pulse: null });
export const useWaterBinding = () => useContext(Context);

/** Native capture runs before OrbitControls' target/bubble handlers. A gesture never changes owner mid-drag. */
export function IslandInteraction({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const { gl, camera, scene, controls, invalidate } = useThree();
  const binding = useMemo<WaterBinding>(
    () => ({ mesh: null, pulse: null }),
    [],
  );
  useEffect(() => {
    const orbit = controls as OrbitControlsImpl | null;
    if (!orbit) return;
    const canvas = gl.domElement,
      session = new GestureSession();
    const ray = new Raycaster(),
      mouse = new Vector2();
    const sampler = new WaterStrokeSampler();
    let startX = 0,
      startY = 0,
      auto = orbit.autoRotate;
    const hit = (event: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        return null;
      mouse.set(
        ((event.clientX - r.left) / r.width) * 2 - 1,
        1 - ((event.clientY - r.top) / r.height) * 2,
      );
      ray.setFromCamera(mouse, camera);
      scene.updateMatrixWorld();
      const intersections = ray
        .intersectObjects(scene.children, true)
        .filter((h) => {
          let obj = h.object;
          while (obj) {
            if (!obj.visible || obj.userData.ignorePicking) return false;
            if (!obj.parent) break;
            obj = obj.parent;
          }
          return h.object instanceof Mesh;
        });
      for (const h of intersections) {
        if (h.object === binding.mesh) {
          const local = binding.mesh.worldToLocal(h.point.clone());
          if (
            ellipseDistance(local.x, local.z) <= 0 ||
            terrainHeight(local.x, local.z) >= local.y - WATER_CONTACT_GAP
          )
            continue;
          return [local.x, local.z] as [number, number];
        }
        return null;
      }
      return null;
    };
    const release = () => {
      const wasActive = session.mode !== "idle";
      for (const id of session.pointers)
        if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      session.cancel();
      sampler.reset();
      orbit.enableRotate = true;
      if (wasActive) orbit.autoRotate = auto;
      canvas.dataset.gesture = "idle";
      invalidate();
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || event.target !== canvas) return;
      if (!session.pointers.size) {
        auto = orbit.autoRotate;
        startX = event.clientX;
        startY = event.clientY;
      }
      const point = enabled ? hit(event) : null;
      session.begin(event.pointerId, !!point);
      sampler.reset(
        session.mode === "water" ? point : null,
        event.timeStamp / 1000,
      );
      orbit.autoRotate = false;
      orbit.enableRotate = session.mode !== "water";
      canvas.dataset.gesture = session.mode;
      if (import.meta.env.DEV) canvas.dataset.lastGesture = session.mode;
      if (session.mode === "water") canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (session.mode !== "water" || !session.pointers.has(event.pointerId))
        return;
      if (!event.buttons) {
        release();
        return;
      }
      if (Math.hypot(event.clientX - startX, event.clientY - startY) < 4)
        return;
      const point = hit(event);
      if (!point) {
        sampler.reset();
        return;
      }
      const stroke = sampler.move(point, event.timeStamp / 1000);
      if (stroke) binding.pulse?.(stroke);
    };
    const up = (event: PointerEvent) => {
      if (!session.pointers.has(event.pointerId)) return;
      if (session.mode === "water") {
        const stroke = sampler.flush();
        if (stroke) binding.pulse?.(stroke);
      }
      session.end(event.pointerId);
      if (session.mode === "idle") {
        orbit.enableRotate = true;
        orbit.autoRotate = auto;
        sampler.reset();
        canvas.dataset.gesture = "idle";
        invalidate();
      }
    };
    canvas.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      canvas.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      release();
    };
  }, [enabled, gl, camera, scene, controls, binding, invalidate]);
  return <Context.Provider value={binding}>{children}</Context.Provider>;
}
