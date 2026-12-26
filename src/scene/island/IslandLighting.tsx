import { Environment, Lightformer } from "@react-three/drei";

/** The same local environment used by the standalone island. No remote assets. */
export function IslandLighting() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#fffdf5", "#c1b7a2", 0.7]} />
      <directionalLight
        position={[-3, 8, 5]}
        intensity={2.1}
        color="#fff5e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[5, 3, -4]} intensity={0.5} color="#e5f1f5" />
      <directionalLight
        position={[0, -5, 3]}
        intensity={0.45}
        color="#f3e5d0"
      />
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2}
          color="#fff9ee"
          scale={[6, 3, 1]}
          position={[-3, 6, 4]}
          rotation={[-Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#e4eef2"
          scale={[4, 2, 1]}
          position={[4, 3, -3]}
          rotation={[0, Math.PI, 0]}
        />
      </Environment>
    </>
  );
}
