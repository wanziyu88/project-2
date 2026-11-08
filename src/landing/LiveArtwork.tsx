import { useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bounds, Edges } from "@react-three/drei";
import { Group, Quaternion, Vector3 } from "three";
import { CabinScene } from "@/scene/cabin/CabinScene";
import { FULL_CABIN } from "@/scene/cabin/cabinState";
import { CabinLighting } from "@/scene/cabin/CabinLighting";
import { BoxHouseScene } from "@/scene/boxhouse/BoxHouseScene";
import { allModules as boxModules } from "@/scene/boxhouse/boxHouseConfig";
import { IslandScene } from "@/scene/island/IslandScene";
import { IslandLighting } from "@/scene/island/IslandLighting";
import { allModules } from "@/scene/island/islandConfig";
import type { SceneTemplate } from "@/types";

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
const HERO_TILES: readonly [number, number][] = [
  [-2.354, 1.238], [-0.739, -1.511], [-1.526, 0.284],
  [0.028, -1.491], [-2.361, 2.031], [-0.745, -0.718],
  [-1.533, 1.077], [0.021, -0.697], [1.658, -2.207],
  [-2.348, 3.026], [-0.733, 0.277], [0.898, -1.384],
  [2.534, -2.895], [-1.507, 1.996], [0.034, 0.298],
  [1.664, -1.364], [3.526, -2.648], [-2.355, 3.820],
  [-0.739, 1.070], [-1.513, 2.788], [0.027, 1.091],
  [0.908, -0.483], [2.545, -1.993], [1.674, -0.462],
  [3.311, -1.972], [0.902, 0.311], [2.538, -1.199],
  [1.668, 0.332], [3.304, -1.178],
];
function HeroModel() {
  return <group name="landing-forest-model">
    {HERO_TILES.map(([x,z],i)=>{
      const h=.18;
      const color=["#28ead7","#70efdf","#7cf4df","#62ebd7"][i%4];
      return <mesh key={i} name={`independent-tile-${i}`} position={[x,h/2,z]} castShadow receiveShadow>
        <boxGeometry args={[.75,h,.75]}/>
        {Array.from({length:6},(_,face)=>face===2 ? <meshBasicMaterial toneMapped={false} key={face} attach={`material-${face}`} color={[2,15].includes(i)?"#ffc3eb":color}/> : <meshStandardMaterial key={face} attach={`material-${face}`} color="#e9f4ef" roughness={.65}/>)}
        <Edges color="white" threshold={20}/>
      </mesh>;
    })}
    <WhiteTree position={[HERO_TILES[7][0],.18,HERO_TILES[7][1]]} scale={1.12}/>
    <WhiteTree position={[HERO_TILES[23][0],.18,HERO_TILES[23][1]]} scale={.83}/>
    <WhiteTree position={[HERO_TILES[13][0],.18,HERO_TILES[13][1]]} scale={.58}/>
  </group>;
}
function Rotation({active,children}:{active:boolean;children:ReactNode}) {
  const group=useRef<Group>(null);
  useFrame((_,dt)=>{if(active&&group.current)group.current.rotation.y+=Math.min(dt,.05)*.12;});
  return <group ref={group}>{children}</group>;
}
export function LiveArtwork({template}:{template?:SceneTemplate}) {
  const host=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(false),[reduced,setReduced]=useState(false),[pageVisible,setPageVisible]=useState(!document.hidden);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"150px"});
    if(host.current)observer.observe(host.current);
    const media=matchMedia("(prefers-reduced-motion: reduce)");const update=()=>setReduced(media.matches);update();media.addEventListener("change",update);
    const visibility=()=>setPageVisible(!document.hidden);document.addEventListener("visibilitychange",visibility);
    return ()=>{observer.disconnect();media.removeEventListener("change",update);document.removeEventListener("visibilitychange",visibility);};
  },[]);
  return <div ref={host} className="live-artwork" role="img" aria-label={template?"完整场景三维旋转预览":"青绿与粉色独立地块上的白色立体树木"}>
    {visible&&<Canvas shadows orthographic camera={{position:[8,8,8],zoom:45,near:.1,far:100}} dpr={[1,1.5]} frameloop={pageVisible&&!reduced&&template?"always":"demand"} gl={{alpha:true,antialias:true}}>
      {template==="treehouse"?<CabinLighting/>:template==="pond"?<IslandLighting/>:<><ambientLight intensity={1.5}/><directionalLight position={[-4,8,5]} intensity={2} castShadow shadow-mapSize={[1024,1024]}/></>}
      <Bounds fit clip margin={template ? (template === "pond" ? 1.08 : 1.28) : .72}>
        <Rotation active={!!template&&pageVisible&&!reduced}>
          {!template?<HeroModel/>:template==="treehouse"?<CabinScene progress={FULL_CABIN} motionEnabled={false}/>:template==="dollhouse"?<BoxHouseScene progress={boxModules(1)} open onOpenChange={()=>{}} motionEnabled={false} paused/>:<IslandScene progress={allModules(1)} animate={false}/>}
        </Rotation>
      </Bounds>
      {!template&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,-.015,0]} receiveShadow><planeGeometry args={[30,30]}/><shadowMaterial transparent opacity={.12}/></mesh>}
    </Canvas>}
  </div>;
}
