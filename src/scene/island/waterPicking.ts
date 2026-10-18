import { Matrix4, Ray, Vector3, type Mesh } from "three";
import {
  HALF_X,
  HALF_Z,
  WATER_LEVEL,
  MAX_RIPPLE_DISPLACEMENT,
  ellipseRadius,
  terrainHeight,
  WATER_CONTACT_GAP,
} from "./habitat";

export function surfaceRaycast(
  sampleHeight: (positionX: number, positionZ: number) => number,
): Mesh["raycast"] {
  const inverse = new Matrix4(),
    localRay = new Ray(),
    point = new Vector3();
  return function (this: Mesh, raycaster, intersections) {
    inverse.copy(this.matrixWorld).invert();
    localRay.copy(raycaster.ray).applyMatrix4(inverse);
    if (localRay.direction.y >= -0.0001) return;
    const extent = MAX_RIPPLE_DISPLACEMENT + 0.04;
    let entry = Math.max(
      0,
      (WATER_LEVEL + extent - localRay.origin.y) / localRay.direction.y,
    );
    let exit =
      (WATER_LEVEL - extent - localRay.origin.y) / localRay.direction.y;
    for (const [axis, half] of [
      ["x", HALF_X],
      ["z", HALF_Z],
    ] as const) {
      if (Math.abs(localRay.direction[axis]) < 0.000001) {
        if (Math.abs(localRay.origin[axis]) > half) return;
      } else {
        const first =
          (-half - localRay.origin[axis]) / localRay.direction[axis];
        const second =
          (half - localRay.origin[axis]) / localRay.direction[axis];
        entry = Math.max(entry, Math.min(first, second));
        exit = Math.min(exit, Math.max(first, second));
      }
    }
    if (exit <= entry) return;
    const difference = (distance: number) => {
      localRay.at(distance, point);
      return point.y - sampleHeight(point.x, point.z);
    };
    let previousDistance = entry,
      previousHeight = difference(entry);
    for (let step = 1; step <= 32; step++) {
      const distance = entry + ((exit - entry) * step) / 32;
      const height = difference(distance);
      if (previousHeight >= 0 && height <= 0) {
        let lower = previousDistance,
          upper = distance;
        for (let iteration = 0; iteration < 14; iteration++) {
          const middle = (lower + upper) / 2;
          if (difference(middle) > 0) lower = middle;
          else upper = middle;
        }
        localRay.at((lower + upper) / 2, point);
        if (
          ellipseRadius(point.x, point.z) <= 1 &&
          terrainHeight(point.x, point.z) < point.y - WATER_CONTACT_GAP
        ) {
          const worldPoint = point.clone().applyMatrix4(this.matrixWorld);
          const worldDistance = worldPoint.distanceTo(raycaster.ray.origin);
          if (worldDistance >= raycaster.near && worldDistance <= raycaster.far)
            intersections.push({
              distance: worldDistance,
              point: worldPoint,
              object: this,
            });
          return;
        }
      }
      previousDistance = distance;
      previousHeight = height;
    }
  };
}
