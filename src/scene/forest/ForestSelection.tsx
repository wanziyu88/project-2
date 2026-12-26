import { useEffect, useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Group,
  NormalBlending,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutlinePass } from "three/examples/jsm/postprocessing/OutlinePass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildHomePlotParts, buildPlotParts, type Shape } from "./forestAssets";
import { plotCenter, type ForestMemory } from "./forestState";

export function ForestSelection({
  target,
  home = false,
  origin,
  animation,
  selected,
  geometry,
}: {
  target: ForestMemory | null;
  home?: boolean;
  origin: [number, number];
  animation: MutableRefObject<{ windId: string | null; wind: number }>;
  selected: boolean;
  geometry: Record<Shape, BufferGeometry>;
}) {
  const { gl, scene, camera, size } = useThree();
  const proxy = useMemo(() => {
    const group = new Group(),
      mat = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    if (target) {
      const [x, z] = plotCenter(target);
      for (const part of home ? buildHomePlotParts(target) : buildPlotParts(target)) {
        const mesh = new Mesh(
          geometry[part.shape],
          part.shape === "tile" || part.shape === "pinkTile" ? new MeshPhysicalMaterial({ color: part.color, roughness: .2, transmission: .35, thickness: .12, ior: 1.4, clearcoat: .35 }) : new MeshStandardMaterial({
            color: part.color,
            roughness: 0.94,
            flatShading: false,
          }),
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.set(
          part.p[0] + x - origin[0],
          part.p[1],
          part.p[2] + z - origin[1],
        );
        mesh.quaternion.fromArray(part.q);
        mesh.scale.fromArray(part.s);
        mesh.userData.water = part.shape === "water";
        mesh.userData.base = mesh.position.clone();
        mesh.userData.q = mesh.quaternion.clone();
        if (part.plantRoot)
          mesh.userData.root = new Vector3(
            part.plantRoot[0] + x - origin[0],
            part.plantRoot[1],
            part.plantRoot[2] + z - origin[1],
          );
        group.add(mesh);
      }
    }
    return { group, mat };
  }, [target, origin[0], origin[1], geometry, home]);
  const pipeline = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const outline = new OutlinePass(
      new Vector2(size.width, size.height),
      scene,
      camera,
      proxy.group.children.filter((o) => !o.userData.water),
    );
    outline.edgeStrength = selected ? 4 : 2;
    outline.edgeThickness = 1.25;
    outline.edgeGlow = 1.1;
    outline.pulsePeriod = 0;
    outline.visibleEdgeColor.set("#ffffff");
    outline.hiddenEdgeColor.set(0);
    outline.overlayMaterial.blending = NormalBlending;
    outline.overlayMaterial.fragmentShader =
      outline.overlayMaterial.fragmentShader.replace(
        "gl_FragColor = finalColor;",
        "float a=clamp(max(finalColor.r,max(finalColor.g,finalColor.b))*4.0,0.0,0.95); gl_FragColor=vec4(4.0,4.0,4.0,a);",
      );
    composer.addPass(outline);
    composer.addPass(new OutputPass());
    return { composer, outline };
  }, [gl, scene, camera, proxy, selected]);
  useEffect(() => {
    scene.add(proxy.group);
    return () => {
      scene.remove(proxy.group);
      proxy.mat.dispose();
      proxy.group.children.forEach((obj) =>
        ((obj as Mesh).material as MeshStandardMaterial).dispose(),
      );
    };
  }, [scene, proxy]);
  useEffect(() => {
    pipeline.composer.setSize(size.width, size.height);
  }, [pipeline, size]);
  useEffect(
    () => () => {
      pipeline.composer.dispose();
      pipeline.outline.dispose();
    },
    [pipeline],
  );
  useEffect(() => {
    const old = gl.info.autoReset;
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = old;
    };
  }, [gl]);
  useFrame(() => {
    gl.info.reset();
    if (!target) {
      gl.render(scene, camera);
      return;
    }
    for (const obj of proxy.group.children) {
      const m = obj as Mesh,
        root = m.userData.root as Vector3 | undefined;
      m.position.copy(m.userData.base);
      m.quaternion.copy(m.userData.q);
      if (root && animation.current.windId === target.id) {
        const angle = animation.current.wind;
        m.position
          .sub(root)
          .applyAxisAngle(new Vector3(0, 0, 1), angle)
          .add(root);
        m.rotateOnWorldAxis(new Vector3(0, 0, 1), angle);
      }
    }
    pipeline.composer.render();
  }, 1);
  return null;
}
