import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Box3, BoxGeometry, CanvasTexture, Group, MathUtils, Raycaster, RepeatWrapping, SRGBColorSpace, Vector2, Vector3 } from "three";
import { CabinScene } from "@/scene/cabin/CabinScene";
import { FULL_CABIN } from "@/scene/cabin/cabinState";
import { BoxHouseScene } from "@/scene/boxhouse/BoxHouseScene";
import { allModules as boxModules } from "@/scene/boxhouse/boxHouseConfig";
import { IslandScene } from "@/scene/island/IslandScene";
import { allModules as islandModules } from "@/scene/island/islandConfig";
import ShelfObjects from "./ShelfObjects";
import { cabinetDescription, cabinetResetPath } from "./cabinetInscription";
import poplar from "./assets/poplar-grain.jpg";

type Triple = [number, number, number];

function Board({ position, size, horizontal = false, color = "#fffdf6" }: {
  position: Triple; size: Triple; horizontal?: boolean; color?: string;
}) {
  const grain = useTexture(poplar);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.colorSpace = SRGBColorSpace;
  const [w,h,d] = size;
  const geometry = useMemo(() => {
    const box = new BoxGeometry(w,h,d);
    const {position: vertices, normal, uv} = box.attributes;
    for (let i=0; i<vertices.count; i++) {
      const x=vertices.getX(i), y=vertices.getY(i), z=vertices.getZ(i);
      const u=Math.abs(normal.getX(i)) > .5 ? z : x;
      const v=Math.abs(normal.getY(i)) > .5 ? z : y;
      uv.setXY(i,(horizontal ? v : u)/7.5,(horizontal ? u : v)/1.7);
    }
    return box;
  },[w,h,d,horizontal]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} position={position} castShadow receiveShadow>
    <meshStandardMaterial map={grain} bumpMap={grain} bumpScale={.005} color={color} roughness={.77}/>
  </mesh>;
}

function EngravedPanel({width, pixels}:{width:number; pixels:number}) {
  const height = 1.23;
  const wood = useTexture(poplar);
  const textures = useMemo(() => {
    const face = document.createElement("canvas");
    face.width = 2048;
    face.height = Math.round(face.width * height / width);
    const relief = face.cloneNode() as HTMLCanvasElement;
    const paint = face.getContext("2d")!;
    const depth = relief.getContext("2d")!;
    paint.drawImage(wood.image, 0, 0, face.width, face.height);
    depth.fillStyle = "white";
    depth.fillRect(0, 0, face.width, face.height);
    const left = face.width * .08;
    const titleSize = Math.min(face.height * .28, face.width * .067);
    for (const context of [paint, depth]) {
      context.fillStyle = context === depth ? "#202020" : "rgba(83,61,37,.8)";
      context.font = `700 ${titleSize * .31}px Inter, Arial, sans-serif`;
      context.fillText("EXPLORE WORLDS", left, face.height * .39);
      context.font = `700 ${titleSize}px Inter, Arial, sans-serif`;
      context.fillText("Team World Gallery", left, face.height * .74);

      if (pixels >= 780) {
        const fontSize = face.width * 13 / pixels;
        const lineHeight = fontSize * 1.35;
        context.fillStyle = context === depth ? "#555" : "#493922";
        context.font = `500 ${fontSize}px Arial, sans-serif`;
        const lines: string[] = [];
        let line = "";
        for (const word of cabinetDescription.split(" ")) {
          const next = line ? `${line} ${word}` : word;
          if (context.measureText(next).width > face.width * .34) {
            lines.push(line);
            line = word;
          } else {
            line = next;
          }
        }
        lines.push(line);
        lines.forEach((text, index) => {
          const y = face.height * .55 + (index - (lines.length - 1) / 2) * lineHeight;
          context.fillText(text, face.width * .56, y);
        });
      }

      context.save();
      const iconSize = Math.min(face.height * .24, face.width * 24 / pixels);
      context.translate(face.width * .956 - iconSize / 2, face.height * .24 - iconSize / 2);
      context.scale(iconSize / 24, iconSize / 24);
      context.strokeStyle = context === depth ? "#202020" : "#65492d";
      context.lineWidth = 2;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke(new Path2D(cabinetResetPath));
      context.restore();
    }
    const map = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    return { map, bumpMap: new CanvasTexture(relief) };
  }, [width, pixels, wood]);
  useEffect(()=>()=>{textures.map.dispose(); textures.bumpMap.dispose();},[textures]);
  return <mesh position={[0,2.32,1.51]} castShadow receiveShadow>
    <boxGeometry args={[width,height,.15]}/>
    <meshStandardMaterial {...textures} bumpScale={.026} roughness={.77}/>
  </mesh>;
}

const exhibitYaws = [-.32, -.17, -.22];
const viewDistance = 15;
type FigureView = { pivot: Group; radius: number };
type FocusProps = { focused: number | null; onReturn: () => void };

function Figure({children,x,floor,width,index,figures}: {
  children: ReactNode;
  x: number;
  floor: number;
  width: number;
  index: number;
  figures: RefObject<(FigureView | undefined)[]>;
}) {
  const pivot = useRef<Group>(null);
  const model = useRef<Group>(null);
  useLayoutEffect(() => {
    const turntable = pivot.current!;
    const group = model.current!;
    const heading = turntable.rotation.y;
    turntable.rotation.y = 0;
    turntable.position.set(0,0,0);
    group.scale.setScalar(1);
    group.position.set(0,0,0);
    group.updateWorldMatrix(true,true);
    const bounds = new Box3().setFromObject(group,true);
    bounds.translate(group.getWorldPosition(new Vector3()).negate());
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    const scale = Math.min(width / size.x, 1.83 / size.y, 2.18 / size.z);
    group.scale.setScalar(scale);
    group.position.copy(center.multiplyScalar(-scale));
    turntable.position.set(0, floor + size.y * scale / 2, .13);
    turntable.rotation.y = heading;
    figures.current[index] = { pivot: turntable, radius: size.length() * scale / 2 };
    return () => { figures.current[index] = undefined; };
  }, [floor, width, index, figures]);

  return <group position-x={x}>
    <group ref={pivot} rotation-y={exhibitYaws[index]}><group ref={model}>{children}</group></group>
  </group>;
}

function CabinetView({focused, onReturn, figures}: FocusProps & {
  figures: RefObject<(FigureView | undefined)[]>;
}) {
  const { gl, camera, invalidate, size } = useThree();
  const overviewX = useRef(0);
  const look = useRef(new Vector3());
  const center = useRef(new Vector3());
  const destination = useRef(new Vector3());
  const reduce = useRef(false);
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);

  useEffect(() => {
    const section = gl.domElement.closest("section");
    if (!section) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      reduce.current = media.matches;
      if (media.matches) overviewX.current = 0;
      invalidate();
    };
    const reset = () => {
      overviewX.current = 0;
      invalidate();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduce.current) return;
      const rect = section.getBoundingClientRect();
      overviewX.current = ((event.clientX - rect.left) / rect.width * 2 - 1) * .65;
      invalidate();
    };
    updateMotion();
    media.addEventListener("change", updateMotion);
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", reset);
    return () => {
      media.removeEventListener("change", updateMotion);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", reset);
    };
  }, [gl, invalidate]);

  useEffect(() => {
    if (focused === null) return;
    invalidate();
    const canvas = gl.domElement;
    const ray = new Raycaster();
    const cursor = new Vector2();
    const hitsExhibit = (event: MouseEvent) => {
      const figure = figures.current[focused];
      if (!figure || !canvas.contains(event.target as Node)) return false;
      const rect = canvas.getBoundingClientRect();
      cursor.set(
        (event.clientX - rect.left) / rect.width * 2 - 1,
        1 - (event.clientY - rect.top) / rect.height * 2,
      );
      ray.setFromCamera(cursor, camera);
      return ray.intersectObject(figure.pivot, true).length > 0;
    };
    const down = (event: PointerEvent) => {
      ignoreClick.current = false;
      if (event.button !== 0 || !event.isPrimary || !hitsExhibit(event)) return;
      drag.current = { id: event.pointerId, x: event.clientX, moved: false };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const gesture = drag.current;
      const figure = figures.current[focused];
      if (!gesture || !figure || gesture.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      if (!gesture.moved && Math.abs(dx) < 3) return;
      gesture.moved = true;
      gesture.x = event.clientX;
      figure.pivot.rotation.y += dx * Math.PI * 2 / Math.max(280, canvas.clientWidth);
      invalidate();
    };
    const release = (event: PointerEvent) => {
      if (drag.current?.id !== event.pointerId) return;
      ignoreClick.current = event.type === "pointerup" && drag.current.moved;
      drag.current = null;
      invalidate();
    };
    const click = (event: MouseEvent) => {
      if (ignoreClick.current && canvas.contains(event.target as Node)) {
        ignoreClick.current = false;
        return;
      }
      if (!hitsExhibit(event)) onReturn();
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("lostpointercapture", release);
    canvas.addEventListener("pointercancel", release);
    document.addEventListener("click", click, true);
    return () => {
      drag.current = null;
      ignoreClick.current = false;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("lostpointercapture", release);
      canvas.removeEventListener("pointercancel", release);
      document.removeEventListener("click", click, true);
    };
  }, [focused, figures, gl, camera, invalidate, onReturn]);

  useFrame((_, delta) => {
    const selected = focused === null ? undefined : figures.current[focused];
    const dt = Math.min(delta, .05);
    center.current.set(0, 0, 0);
    destination.current.set(overviewX.current, 0, viewDistance);
    if (selected) {
      selected.pivot.getWorldPosition(center.current);
      // Match the gallery camera's 26-degree FOV and leave room for a full revolution.
      const halfFrame = Math.tan(MathUtils.degToRad(13)) * Math.min(1, size.width / size.height);
      const distance = selected.radius / (halfFrame * .77);
      destination.current.copy(center.current);
      destination.current.y += distance * .055;
      destination.current.z += distance;
    }

    const moving = camera.position.distanceToSquared(destination.current) > .000004
      || look.current.distanceToSquared(center.current) > .000004;
    const blend = moving && !reduce.current ? 1 - Math.exp(-11 * dt) : 1;
    camera.position.lerp(destination.current, blend);
    look.current.lerp(center.current, blend);
    camera.lookAt(look.current);
    if (moving && !reduce.current) invalidate();

    figures.current.forEach((figure, index) => {
      if (!figure) return;
      const rotation = figure.pivot.rotation;
      if (index === focused) {
        if (!moving && !reduce.current && !drag.current && !document.hidden) {
          rotation.y += dt * .65;
          invalidate();
        }
        return;
      }
      const difference = exhibitYaws[index] - rotation.y;
      const angle = Math.atan2(Math.sin(difference), Math.cos(difference));
      if (!reduce.current && Math.abs(angle) > .002) {
        rotation.y += angle * (1 - Math.exp(-11 * dt));
        invalidate();
      } else {
        rotation.y = exhibitYaws[index];
      }
    });
  });
  return null;
}

function Display({ready,positions,resetCount,focused,onReturn}:FocusProps & {ready:()=>void;positions:number[];resetCount:number}) {
  useEffect(ready,[ready]);
  const aspect=useThree(s=>s.size.width/s.size.height);
  const pixels=useThree(s=>s.size.width);
  const width=6.12*aspect;
  const figures=useRef<(FigureView | undefined)[]>([]);
  return <>
    <CabinetView focused={focused} onReturn={onReturn} figures={figures}/>
    <hemisphereLight args={["#fff6e9","#e6cdb3",1.55]}/>
    <directionalLight position={[-3,5.5,8]} intensity={2.45} color="#fff0db" castShadow
      shadow-mapSize={[2048,2048]} shadow-camera-left={-7} shadow-camera-right={7}
      shadow-camera-top={6} shadow-camera-bottom={-6} shadow-normalBias={.012} shadow-bias={-.00018}/>
    <directionalLight position={[4,1,5]} intensity={.64} color="#fff8ee"/>
    <ShelfObjects key={resetCount} width={width} interactive={focused === null}/>
    <EngravedPanel width={width-.26} pixels={pixels}/>
    <Board position={[0,0,-1.24]} size={[width,6.06,.12]} color="#f4f0e5"/>
    {[-1,1].map(side=><Board key={side} position={[side*(width/2-.07),0,.18]} size={[.14,6.06,2.85]}/>)}
    {[2.96,1.68,-.60,-2.94].map(y=><Board key={y} position={[0,y,.18]} size={[width-.26,.15,2.85]} horizontal/>)}
    <Figure x={width*(positions[0]-.5)} floor={-.525} width={width*.30} index={0} figures={figures}><CabinScene progress={FULL_CABIN} motionEnabled={false}/></Figure>
    <Figure x={width*(positions[1]-.5)} floor={-.525} width={width*.30} index={1} figures={figures}><BoxHouseScene progress={boxModules(1)} open onOpenChange={()=>{}} motionEnabled={false} paused/></Figure>
    <Figure x={width*(positions[2]-.5)} floor={-2.865} width={width*.44} index={2} figures={figures}><IslandScene showClouds={false} progress={islandModules(1)} animate={false}/></Figure>
  </>;
}
class CabinetFallback extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed ? null : this.props.children;}
}

export default function GalleryCabinet({positions,resetCount,focused,onReturn}:FocusProps & {positions:number[];resetCount:number}){
  const host=useRef<HTMLDivElement>(null);
  const [ready,setReady]=useState(false);
  const markReady=useMemo(()=>()=>setReady(true),[]);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:"200px"});
    observer.observe(host.current!);
    return ()=>observer.disconnect();
  },[]);
  return <div className={visible && ready ? "cabinet-render cabinet-ready" : "cabinet-render"} ref={host} aria-hidden="true">
    {visible&&<CabinetFallback><Canvas shadows frameloop="demand" dpr={[1,1.5]} camera={{position:[0,0,viewDistance],fov:26}}><Display ready={markReady} positions={positions} resetCount={resetCount} focused={focused} onReturn={onReturn}/></Canvas></CabinetFallback>}
  </div>;
}
