import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Object3D,
} from "three";

function moduleOf(object: Object3D): string | undefined {
  for (let node: Object3D | null = object; node; node = node.parent)
    if (node.userData.sceneModule) return node.userData.sceneModule;
}

function createPass() {
  const target = new WebGLRenderTarget(1, 1, {
    samples: 4,
  });
  const size = new Vector2();
  const cursor = new Vector2(-10, -10);
  const hover = new Vector2(-10, -10);
  const ray = new Raycaster();
  const radius = { value: 1 };
  const materials = new Map<
    string,
    { mask: MeshBasicMaterial; paper: ShaderMaterial }
  >();
  function get(id: string) {
    const existing = materials.get(id);
    if (existing) return existing;
    // A single flat ID for every visible surface of this module, including instances.
    // Binary RGB corners keep each ID distinct under multisample resolve.
    const index = materials.size + 1;
    const code = new Color(index & 1, (index >> 1) & 1, (index >> 2) & 1);
    const mask = new MeshBasicMaterial({
      color: code,
      side: DoubleSide,
      toneMapped: false,
    });
    const paper = new ShaderMaterial({
      side: DoubleSide,
      toneMapped: false,
      uniforms: {
        ids: { value: target.texture },
        size: { value: size },
        radius,
        code: { value: code },
        hover: { value: hover },
        idleInk: { value: new Color("#BBC3C4") },
        ink: { value: new Color("#02A697") },
      },
      vertexShader: `
        varying vec3 viewPosition;
        void main() {
          vec4 p = vec4(position, 1.);
          #ifdef USE_INSTANCING
            p = instanceMatrix * p;
          #endif
          vec4 view = modelViewMatrix * p;
          viewPosition = view.xyz;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec3 viewPosition;
        uniform sampler2D ids;
        uniform vec2 size;
        uniform vec3 code;
        uniform float radius;
        uniform vec3 ink, idleInk;
        uniform vec2 hover;
        void main() {
          vec2 uv = gl_FragCoord.xy / size;
          float edge = 0.;
          for (int i = 0; i < 8; ++i) {
            float angle = float(i) * 0.78539816;
            vec2 offset = vec2(cos(angle), sin(angle)) * radius / size;
            vec3 delta = abs(texture2D(ids, uv + offset).rgb - code);
            edge = max(edge, max(delta.r, max(delta.g, delta.b)));
          }
          // Two fixed paper tones define planes without lights or shadows.
          vec3 face = normalize(cross(dFdx(viewPosition), dFdy(viewPosition)));
          vec3 white = mix(vec3(.87,.91,.91), vec3(1.), step(-.15, face.y - .45 * face.x));
          float distancePx = length((uv-hover)*size) / radius;
          vec3 outline = mix(ink, idleInk, smoothstep(32., 76., distancePx));
          gl_FragColor = vec4(mix(white, outline, smoothstep(.08,.92,edge)), 1.);
          #include <colorspace_fragment>
        }`,
    });
    const pair = { mask, paper };
    materials.set(id, pair);
    return pair;
  }
  return {
    target,
    cursor,
    hover,
    ray,
    size,
    radius,
    get,
    dispose() {
      target.dispose();
      materials.forEach(({ mask, paper }) => {
        mask.dispose();
        paper.dispose();
      });
      materials.clear();
    },
  };
}

export function ModuleSilhouettes({
  progress,
}: {
  progress: Record<string, number>;
}) {
  const pass = useMemo(createPass, []);
  const { gl: renderer, invalidate } = useThree();
  useEffect(() => {
    const canvas = renderer.domElement;
    const clear = () => {
      pass.cursor.set(-10, -10);
      invalidate();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      pass.cursor.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((event.clientY - rect.top) / rect.height) * 2,
      );
      invalidate();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", clear);
    canvas.addEventListener("pointercancel", clear);
    window.addEventListener("blur", clear);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", clear);
      canvas.removeEventListener("pointercancel", clear);
      window.removeEventListener("blur", clear);
      pass.dispose();
    };
  }, [pass, renderer, invalidate]);
  useFrame(({ gl, camera, scene }) => {
    gl.getDrawingBufferSize(pass.size);
    pass.target.setSize(pass.size.x, pass.size.y);
    pass.radius.value = 1.05 * gl.getPixelRatio();
    const originalLayer = camera.layers.mask;
    const previousTarget = gl.getRenderTarget();
    const shadows = gl.shadowMap.enabled;
    const changed: {
      mesh: Mesh;
      material: Mesh["material"];
      cast: boolean;
      receive: boolean;
      layers: number;
      paper: ShaderMaterial;
    }[] = [];
    // Scene components emit parts in assembly order. Keep the water surface
    // and volume together because they share a transmissive material.
    const modules = new Map<string, Mesh[][]>();
    scene.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      const id = moduleOf(mesh);
      if (!id || progress[id] === 1) return;
      const parts = modules.get(id) ?? [];
      if (
        mesh.name === "interactive-water" &&
        parts.at(-1)?.[0].name === "water-volume"
      )
        parts.at(-1)!.push(mesh);
      else parts.push([mesh]);
      modules.set(id, parts);
    });
    try {
      for (const [id, parts] of modules) {
        const ratio = progress[id] ?? 0;
        const revealed =
          ratio > 0
            ? Math.max(
                1,
                Math.min(parts.length - 1, Math.round(parts.length * ratio)),
              )
            : 0;
        const { mask, paper } = pass.get(id);
        for (const mesh of parts.slice(revealed).flat()) {
          changed.push({
            mesh,
            material: mesh.material,
            cast: mesh.castShadow,
            receive: mesh.receiveShadow,
            layers: mesh.layers.mask,
            paper,
          });
          mesh.material = mask;
          mesh.castShadow = mesh.receiveShadow = false;
          mesh.layers.enable(29);
        }
      }
      camera.layers.set(29);
      gl.shadowMap.enabled = false;
      gl.setRenderTarget(pass.target);
      gl.render(scene, camera);
      // Only activate on the frontmost visible model, not through a colored part.
      pass.hover.set(-10, -10);
      if (Math.abs(pass.cursor.x) <= 1 && Math.abs(pass.cursor.y) <= 1) {
        pass.ray.setFromCamera(pass.cursor, camera);
        const hit = pass.ray
          .intersectObjects(scene.children, true)
          .find(({ object }) => {
            if (!(object instanceof Mesh)) return false;
            for (let node: Object3D | null = object; node; node = node.parent)
              if (!node.visible || node.userData.ignorePicking) return false;
            return true;
          });
        if (hit?.object.layers.isEnabled(29))
          pass.hover.copy(pass.cursor).multiplyScalar(0.5).addScalar(0.5);
      }
      gl.setRenderTarget(previousTarget);
      camera.layers.mask = originalLayer;
      gl.shadowMap.enabled = shadows;
      for (const item of changed) item.mesh.material = item.paper;
      gl.render(scene, camera);
    } finally {
      camera.layers.mask = originalLayer;
      gl.shadowMap.enabled = shadows;
      gl.setRenderTarget(previousTarget);
      for (const { mesh, material, cast, receive, layers } of changed) {
        mesh.material = material;
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        mesh.layers.mask = layers;
      }
    }
  }, 1);
  return null;
}
