import { BoxHouseLighting } from "@/scene/boxhouse/BoxHouseLighting";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bounds } from "@react-three/drei";
import { Group, Quaternion, Vector3 } from "three";

function Rod({a,b,r=.045}:{a:[number,number,number];b:[number,number,number];r?:number}) {
  const start=new Vector3(...a), end=new Vector3(...b), delta=end.clone().sub(start);
  return <mesh name="independent-tree-branch" position={start.add(end).multiplyScalar(.5)} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0,1,0),delta.clone().normalize())} castShadow>
    <cylinderGeometry args={[r*.7,r,delta.length(),7]}/><meshStandardMaterial color="#f1f3f1" roughness={.9}/>
  </mesh>;
}
function WhiteTree({position,scale=1}:{position:[number,number,number];scale?:number}) {
  return <group name="independent-white-tree" position={position} scale={scale}>
    <Rod a={[0,0,0]} b={[0,1.65,0]} r={.065}/>
    {[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5;return <Rod key={i} a={[0,.42,0]} b={[Math.cos(a)*.26,.03,Math.sin(a)*.26]} r={.035}/>;})}
    {[[-.26,1.95,.02,.45],[.22,2.05,.02,.46],[0,2.45,0,.53],[.07,1.68,.12,.38]].map(([x,y,z,r],i)=><mesh key={i} name={`independent-crown-${i}`} position={[x,y,z]} scale={[r,r*1.16,r*.88]} castShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={i%2 ? "#f4f5f4":"#e5e8e6"} flatShading roughness={.95}/></mesh>)}
  </group>;
}
// Inverse isometric projection of the 29 tile centers in LandingArtwork.
// Keep the original gaps and staggered clusters instead of filling a rectangle.
const HERO_TILES: readonly [x: number, z: number, height: number][] = [
  [-2.354, 1.238, .34], [-0.739, -1.511, .52], [-1.526, 0.284, .32],
  [0.028, -1.491, .44], [-2.361, 2.031, .26], [-0.745, -0.718, .40],
  [-1.533, 1.077, .24], [0.021, -0.697, .58], [1.658, -2.207, .42],
  [-2.348, 3.026, .21], [-0.733, 0.277, .52], [0.898, -1.384, .27],
  [2.534, -2.895, .28], [-1.507, 1.996, .36], [0.034, 0.298, .30],
  [1.664, -1.364, .51], [3.526, -2.648, .36], [-2.355, 3.820, .16],
  [-0.739, 1.070, .29], [-1.513, 2.788, .22], [0.027, 1.091, .18],
  [0.908, -0.483, .37], [2.545, -1.993, .22], [1.674, -0.462, .42],
  [3.311, -1.972, .49], [0.902, 0.311, .23], [2.538, -1.199, .32],
  [1.668, 0.332, .17], [3.304, -1.178, .26],
];
const HERO_TREES = [[7, 1.12], [23, .83], [13, .58]] as const;
const TILE_DROP_DURATION = .38;
const TREE_DROP_DURATION = .5;
const tileDropDelays = HERO_TILES.map(([x, z]) => (x - z + 6.2) * .048);
const treeDropStart = Math.max(...tileDropDelays) + TILE_DROP_DURATION;
const heroDrops = [
  ...HERO_TILES.map(([, , height], i) => ({
    y: height / 2, lift: 1.35, delay: tileDropDelays[i], duration: TILE_DROP_DURATION,
  })),
  ...HERO_TREES.map(([tile], i) => ({
    y: HERO_TILES[tile][2], lift: 1.85, delay: treeDropStart + i * .085, duration: TREE_DROP_DURATION,
  })),
];
const heroDropEnd = treeDropStart + (HERO_TREES.length - 1) * .085 + TREE_DROP_DURATION;

function HeroModel({ elapsed, reduced, pageVisible }: {
  elapsed: RefObject<number>;
  reduced: boolean;
  pageVisible: boolean;
}) {
  const model = useRef<Group>(null);
  useFrame(({ invalidate }, delta) => {
    if (!model.current) return;
    if (reduced) elapsed.current = heroDropEnd;

    // Bounds measures the settled layout before the first frame.
    model.current.children.forEach((object, index) => {
      const { y, lift, delay, duration } = heroDrops[index];
      const progress = Math.min(1, Math.max(0, (elapsed.current - delay) / duration));
      object.visible = elapsed.current >= delay;
      object.position.y = y + lift * (1 - progress) ** 3;
    });
    if (pageVisible && elapsed.current < heroDropEnd) {
      elapsed.current = Math.min(heroDropEnd, elapsed.current + Math.min(delta, 1 / 30));
      invalidate();
    }
  });
  return <group ref={model} name="landing-forest-model">
    {HERO_TILES.map(([x, z, height], i) => {
      const color = i === 2 || i === 15 ? "#ffc3eb" : ["#28ead7", "#70efdf", "#7cf4df", "#62ebd7"][i % 4];
      return <mesh key={i} name={`independent-tile-${i}`} position={[x, height / 2, z]} castShadow receiveShadow>
        <boxGeometry args={[.75, height, .75]}/>
        <meshPhysicalMaterial
          color={color}
          roughness={0.65}
          transmission={0.42}
          thickness={height}
          ior={1.3}
          specularIntensity={0.35}
        />
      </mesh>;
    })}
    {HERO_TREES.map(([tile, scale]) => {
      const [x, z, height] = HERO_TILES[tile];
      return <WhiteTree key={tile} position={[x, height, z]} scale={scale} />;
    })}
  </group>;
}
export function LiveArtwork() {
  const host=useRef<HTMLDivElement>(null);
  const heroEntryElapsed = useRef(0);
  const [visible,setVisible]=useState(false),[reduced,setReduced]=useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches),[pageVisible,setPageVisible]=useState(!document.hidden);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"150px"});
    if(host.current)observer.observe(host.current);
    const media=matchMedia("(prefers-reduced-motion: reduce)");const update=()=>setReduced(media.matches);update();media.addEventListener("change",update);
    const visibility=()=>setPageVisible(!document.hidden);document.addEventListener("visibilitychange",visibility);
    return ()=>{observer.disconnect();media.removeEventListener("change",update);document.removeEventListener("visibilitychange",visibility);};
  },[]);
  return <div ref={host} className="live-artwork" role="img" aria-label="White trees on mint and pink plots">
    {visible&&<Canvas shadows orthographic camera={{position:[8,8,8],zoom:45,near:.1,far:100}} dpr={[1,1.5]} frameloop="demand" gl={{alpha:true,antialias:true}}>
      <BoxHouseLighting />
      <Bounds fit clip maxDuration={.01} margin={.72}>
        <HeroModel elapsed={heroEntryElapsed} reduced={reduced} pageVisible={pageVisible} />
      </Bounds>
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.015,0]} receiveShadow><planeGeometry args={[30,30]}/><shadowMaterial transparent opacity={.12}/></mesh>
    </Canvas>}
  </div>;
}
