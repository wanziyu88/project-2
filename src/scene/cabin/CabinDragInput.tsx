import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { TREE_LEAN, type CabinDrag } from "./treeMotion";
/** Bridge host controls to the pure cabin model, without another canvas or UI. */
export function CabinDragInput({ drag }: { drag: CabinDrag }) {
  const { gl, invalidate } = useThree(),
    controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const pointers = useRef(new Set<number>()),
    angles = useRef({ az: 0, polar: 0, ready: false });
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button === 0)
        pointers.current.add(e.pointerId);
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
      drag.x = drag.z = 0;
    };
  }, [gl, drag, invalidate]);
  useFrame((_, dt) => {
    if (!controls) return;
    const az = controls.getAzimuthalAngle(),
      polar = controls.getPolarAngle(),
      last = angles.current;
    const da = Math.atan2(Math.sin(az - last.az), Math.cos(az - last.az)),
      dp = polar - last.polar;
    const dragging = pointers.current.size === 1 && last.ready,
      speed = 0.016 / Math.max(1 / 120, Math.min(dt, 0.04));
    let x = dragging ? (da * Math.cos(az) + dp * Math.sin(az)) * speed : 0,
      z = dragging ? (-da * Math.sin(az) + dp * Math.cos(az)) * speed : 0;
    const length = Math.hypot(x, z);
    if (length > TREE_LEAN) {
      x *= TREE_LEAN / length;
      z *= TREE_LEAN / length;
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
  return null;
}
