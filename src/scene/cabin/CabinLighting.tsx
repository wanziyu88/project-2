export function CabinLighting() {
  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#fff9eb", "#b4c7bd", 1.5]} />
      <directionalLight
        position={[-3, 12, 5]}
        intensity={2.1}
        color="#fff4df"
        castShadow
        shadow-radius={4}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={8}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <directionalLight
        position={[5, 5, -5]}
        intensity={0.75}
        color="#dcefe7"
      />
    </>
  );
}
