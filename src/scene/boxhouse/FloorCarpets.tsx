import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  InstancedMesh,
  Object3D,
  RepeatWrapping,
  Shape,
} from "three";

function Pile({ circle = false }: { circle?: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  const count = circle ? 400 : 1200;
  useLayoutEffect(() => {
    const dummy = new Object3D();
    const color = new Color();
    let seed = 71;
    const rand = () =>
      (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()) * 0.78;
      const x = circle ? -1.62 + Math.cos(a) * r : (rand() - 0.5) * 4.8;
      const z = circle ? -0.45 + Math.sin(a) * r : (rand() - 0.5) * 3.2;
      const h = 0.006 + rand() * (circle ? 0.004 : 0.008);
      dummy.position.set(x, (circle ? 0.257 : 0.224) + h / 2, z);
      dummy.scale.set(0.018 + rand() * 0.016, h, 0.018 + rand() * 0.016);
      dummy.rotation.set(0, rand() * 6.28, 0);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      color
        .set(circle ? "#355e58" : "#e8e2d5")
        .multiplyScalar(0.86 + rand() * 0.2);
      mesh.current!.setColorAt(i, color);
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
    if (mesh.current!.instanceColor)
      mesh.current!.instanceColor.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [circle, count]);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, count]}
      receiveShadow
    >
      <coneGeometry args={[1, 1, 6]} />
      <meshStandardMaterial roughness={0.98} />
    </instancedMesh>
  );
}
export function FloorCarpets({ round }: { round: boolean }) {
  const baseGeometry = useMemo(() => {
    const s = new Shape(),
      x = 2.45,
      z = 1.65,
      r = 0.16;
    s.moveTo(-x + r, -z);
    s.lineTo(x - r, -z);
    s.quadraticCurveTo(x, -z, x, -z + r);
    s.lineTo(x, z - r);
    s.quadraticCurveTo(x, z, x - r, z);
    s.lineTo(-x + r, z);
    s.quadraticCurveTo(-x, z, -x, z - r);
    s.lineTo(-x, -z + r);
    s.quadraticCurveTo(-x, -z, -x + r, -z);
    const g = new ExtrudeGeometry(s, {
      depth: 0.024,
      bevelEnabled: false,
      curveSegments: 6,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  useEffect(() => () => baseGeometry.dispose(), [baseGeometry]);
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const pixels = ctx.createImageData(128, 128);
    let seed = 19;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n = 110 + (seed % 36);
      pixels.data.set([n, n, 255, 255], i);
    }
    ctx.putImageData(pixels, 0, 0);
    const t = new CanvasTexture(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(12, 10);
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group name="boxhouse-layered-carpets">
      <mesh geometry={baseGeometry} position={[0, 0.2, 0]} receiveShadow>
        <meshPhysicalMaterial
          color="#e8e2d5"
          roughness={0.96}
          sheen={0.5}
          sheenColor="#fff5e4"
          normalMap={texture}
        />
      </mesh>
      <Pile />
      {round && (
        <>
          <mesh position={[-1.62, 0.248, -0.45]} receiveShadow>
            <cylinderGeometry args={[0.8, 0.8, 0.018, 64]} />
            <meshPhysicalMaterial
              color="#355e58"
              roughness={0.96}
              sheen={0.5}
              sheenColor="#698c7c"
              normalMap={texture}
            />
          </mesh>
          <Pile circle />
        </>
      )}
    </group>
  );
}
