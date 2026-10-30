import { useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { Vector3 } from "three";
import { plotCenter, type ForestMemory } from "./forestState";
import { plotModelBounds } from "./forestAssets";
import { impactStyle } from "./forestPresentation";

gsap.registerPlugin(useGSAP);
export type ProximityValues = Map<string, { scale: number }>;
export function proximityScale(distance: number, limit = 1.14, radius = 200) {
  return 1 + (limit - 1) * Math.max(0, Math.min(1, 1 - distance / radius));
}

/** Screen-space proximity, based on unscaled anchors so growth cannot feed back into distance. */
export function ForestProximity({
  records,
  origin,
  enabled,
  values,
}: {
  records: ForestMemory[];
  origin: [number, number];
  enabled: boolean;
  values: MutableRefObject<ProximityValues>;
}) {
  const { gl, camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0, inside: false, drag: false });
  const current = useRef({ records, origin, enabled });
  current.current = { records, origin, enabled };
  const tweens = useRef(
    new Map<string, { to: ReturnType<typeof gsap.quickTo>; target: number }>(),
  );
  const position = useRef(new Vector3());
  useGSAP(
    () => {
      const canvas = gl.domElement,
        p = pointer.current;
      const move = (e: PointerEvent) => {
        const b = canvas.getBoundingClientRect();
        p.x = e.clientX - b.left;
        p.y = e.clientY - b.top;
        p.inside = e.pointerType === "mouse";
      };
      const leave = () => {
        p.inside = false;
      };
      const down = () => {
        p.drag = true;
        p.inside = false;
      };
      const up = () => {
        p.drag = false;
        p.inside = false;
      };
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerleave", leave);
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointercancel", up);
      window.addEventListener("pointerup", up);
      window.addEventListener("blur", up);
      document.addEventListener("visibilitychange", up);
      return () => {
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerleave", leave);
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointercancel", up);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("blur", up);
        document.removeEventListener("visibilitychange", up);
        for (const { to } of tweens.current.values()) to.tween.kill();
        tweens.current.clear();
        values.current.clear();
      };
    },
    { dependencies: [gl], revertOnUpdate: true },
  );
  useFrame(() => {
    const live = current.current,
      p = pointer.current,
      ids = new Set(live.records.map((r) => r.id));
    for (const [id, t] of tweens.current) {
      if (!ids.has(id)) {
        t.to.tween.kill();
        tweens.current.delete(id);
        values.current.delete(id);
      }
    }
    for (const r of live.records) {
      let state = values.current.get(r.id);
      if (!state) {
        state = { scale: 1 };
        values.current.set(r.id, state);
      }
      if (!live.enabled) {
        const old = tweens.current.get(r.id);
        if (old) {
          old.to.tween.kill();
          tweens.current.delete(r.id);
        }
        state.scale = 1;
        continue;
      }
      let tween = tweens.current.get(r.id);
      if (!tween) {
        tween = {
          to: gsap.quickTo(state, "scale", {
            duration: 0.35,
            ease: "power2.out",
            overwrite: true,
          }),
          target: 1,
        };
        tweens.current.set(r.id, tween);
      }
      const active = live.enabled && p.inside && !p.drag && !document.hidden;
      let target = 1;
      if (active) {
        const [x, z] = plotCenter(r),
          box = plotModelBounds(r);
        position.current
          .set(
            x - live.origin[0],
            (box.min.y + box.max.y) / 2,
            z - live.origin[1],
          )
          .project(camera);
        const dx = p.x - ((position.current.x + 1) * size.width) / 2,
          dy = p.y - ((1 - position.current.y) * size.height) / 2;
        // Keep the scaled horizontal footprint inside its reserved parcel.
        target = proximityScale(
          Math.hypot(dx, dy),
          Math.min(1.14, 0.985 / impactStyle(r).footprint),
        );
      }
      if (Math.abs(target - tween.target) > 0.0001) {
        tween.to.tween.duration(active ? 0.35 : 0.7);
        tween.to(target);
        tween.target = target;
      }
    }
    const peak = Math.max(
      1,
      ...[...values.current.values()].map((v) => v.scale),
    ).toFixed(3);
    if (gl.domElement.dataset.proximityPeak !== peak)
      gl.domElement.dataset.proximityPeak = peak;
    gl.domElement.dataset.proximityActive = String(
      current.current.enabled &&
        pointer.current.inside &&
        !pointer.current.drag,
    );
  }, -1.5);
  return null;
}
