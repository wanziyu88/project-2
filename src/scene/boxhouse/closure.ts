import { Matrix4, Vector3 } from "three";
import { OBB } from "three/examples/jsm/math/OBB.js";
import {
  BASE_VOLUMES,
  LID_VOLUMES,
  SIZE,
  rigPose,
  type Volume,
} from "./boxHouseConfig";
function volumeBox(volume: Volume) {
  return new OBB(
    new Vector3(...volume.center),
    new Vector3(...volume.size).multiplyScalar(0.5),
  );
}
function transformedBox(volume: Volume, matrix: Matrix4) {
  const box = volumeBox(volume);
  const center = box.center.clone().applyMatrix4(matrix);
  box.applyMatrix4(matrix);
  box.center.copy(center);
  return box;
}
export function closureConflicts(angleDegrees: number) {
  const transform = new Matrix4().makeRotationX(
    (-angleDegrees * Math.PI) / 180,
  );
  transform.setPosition(0, SIZE.hingeY, SIZE.hingeZ);
  const collisions: string[] = [];
  for (const lid of LID_VOLUMES) {
    const box = transformedBox(lid, transform);
    for (const base of BASE_VOLUMES)
      if (box.intersectsOBB(volumeBox(base)))
        collisions.push(`${lid.name}:${base.name}`);
  }
  return collisions;
}
export function ladderConflicts(openness: number) {
  const pose = rigPose(openness);
  const root = new Matrix4()
    .makeRotationX(pose.ladderRoot)
    .setPosition(-2.18, pose.ladderY, pose.ladderZ);
  const child = new Matrix4()
    .makeRotationX(pose.ladderFold)
    .setPosition(0, 0.05, 0.75);
  const obstacles: Volume[] = [
    ...BASE_VOLUMES,
    {
      name: "frontWall",
      center: [0, 0.65, SIZE.depth / 2 - 0.07],
      size: [SIZE.width - 0.5, 1, 0.14],
    },
    {
      name: "floor",
      center: [0, 0.17, 0],
      size: [SIZE.width - 0.28, 0.06, SIZE.depth - 0.28],
    },
    { name: "baseCarpet", center: [0, 0.22, 0], size: [4.9, 0.04, 3.3] },
    {
      name: "roundCarpet",
      center: [-1.62, 0.253, -0.45],
      size: [1.6, 0.028, 1.6],
    },
  ];
  const conflicts: string[] = [];
  for (const [index, matrix] of [
    root,
    root.clone().multiply(child),
  ].entries()) {
    for (const x of [-0.23, 0.23]) {
      const rail = transformedBox(
        { name: "rail", center: [x, 0, 0.375], size: [0.05, 0.05, 0.75] },
        matrix,
      );
      for (const obstacle of obstacles)
        if (rail.intersectsOBB(volumeBox(obstacle)))
          conflicts.push(`${index}:${obstacle.name}`);
    }
  }
  return conflicts;
}
