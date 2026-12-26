/** Shared warm key and neutral fill keep cream, mint and wood distinct. */
export function BoxHouseLighting() {
  return <>
    <ambientLight intensity={0.7} />
    <hemisphereLight args={["#fff8ed", "#b6ada0", 0.65]} />
    <directionalLight position={[-3, 9, 7]} intensity={2.1} color="#fff5e6"
      castShadow shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-7} shadow-camera-right={7}
      shadow-camera-top={7} shadow-camera-bottom={-7}
      shadow-bias={-0.0004} shadow-normalBias={0.035} />
    <directionalLight position={[5, 4, -4]} intensity={0.55} color="#e5eff3" />
  </>;
}
