import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Color,
  Plane,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

export function ForestGrid({
  center,
  origin,
}: {
  center: [number, number];
  origin: [number, number];
}) {
  const { gl, camera } = useThree();
  const pointer = useRef({ x: 0, y: 0, active: false }),
    ray = useMemo(() => new Raycaster(), []),
    plane = useMemo(() => new Plane(new Vector3(0, 1, 0), 0.01), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uPointer: { value: new Vector2() },
          uStrength: { value: 0 },
          uColor: { value: new Color("#668c77") },
        },
        vertexShader: `varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `varying vec3 vWorld;uniform vec2 uPointer;uniform float uStrength;uniform vec3 uColor;void main(){vec2 grid=abs(fract(vWorld.xz-.5)-.5)/max(fwidth(vWorld.xz),vec2(.001));float line=1.-min(min(grid.x,grid.y),1.);float glow=1.-smoothstep(.3,3.2,distance(vWorld.xz,uPointer));float fade=1.-smoothstep(30.,70.,distance(vWorld.xz,cameraPosition.xz));gl_FragColor=vec4(uColor,line*(.025+.23*glow*uStrength)*fade);}`,
      }),
    [],
  );
  useEffect(() => {
    const canvas = gl.domElement;
    function move(e: PointerEvent) {
      const b = canvas.getBoundingClientRect();
      pointer.current = {
        x: ((e.clientX - b.left) / b.width) * 2 - 1,
        y: 1 - ((e.clientY - b.top) / b.height) * 2,
        active: true,
      };
    }
    function leave() {
      pointer.current.active = false;
    }
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointerup", leave);
    window.addEventListener("blur", leave);
    return () => {
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerup", leave);
      window.removeEventListener("blur", leave);
    };
  }, [gl]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    const p = pointer.current;
    ray.setFromCamera(new Vector2(p.x, p.y), camera);
    const hit = ray.ray.intersectPlane(plane, new Vector3());
    if (hit) material.uniforms.uPointer.value.set(hit.x, hit.z);
    material.uniforms.uStrength.value +=
      (Number(p.active) - material.uniforms.uStrength.value) *
      (1 - Math.exp(-dt * 12));
  });
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[center[0] - origin[0], -0.009, center[1] - origin[1]]}
      material={material}
    >
      <planeGeometry args={[160, 160]} />
    </mesh>
  );
}
