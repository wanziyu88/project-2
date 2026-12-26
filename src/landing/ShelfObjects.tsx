import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, Plane, Raycaster, Vector2, Vector3 } from "three";
import RAPIER from "@dimforge/rapier3d-compat";

const books = [
  { w: .16, h: .92, color: "#3a5449", trim: "#dec991" },
  { w: .15, h: .85, color: "#e9dfc8", trim: "#80664a" },
  { w: .17, h: .89, color: "#704839", trim: "#dfbd80" },
];
const shelfY = -2.865;
const frontZ = 1.2;
const propScale = 1.6;
let engine: Promise<void> | undefined;

function Block({size, at, color}: { size:[number,number,number]; at:[number,number,number]; color:string }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.76}/>
  </mesh>;
}

function Book({w,h,color,trim}: typeof books[number]) {
  return <>
    <Block size={[w-.022,h-.024,.37]} at={[0,0,-.006]} color="#e6d8b7"/>
    {[-1,1].map(side=><Block key={side} size={[.014,h,.40]} at={[side*(w-.014)/2,0,0]} color={color}/>)}
    <Block size={[w,h,.032]} at={[0,0,.185]} color={color}/>
    {[-.37,-.32,.34].map(y=><Block key={y} size={[w*.85,.013,.004]} at={[0,y*h,.202]} color={trim}/>)}
    <Block size={[w*.34,.11,.004]} at={[0,.13*h,.202]} color={trim}/>
  </>;
}

function Vase() {
  const profile = useMemo(()=>[
    [.13,-.34],[.19,-.32],[.235,-.22],[.245,-.06],[.216,.08],
    [.15,.19],[.088,.25],[.08,.32],[.09,.34],[.065,.34],[.06,.27],
  ].map(([r,y])=>new Vector2(r,y)),[]);
  return <>
    <mesh castShadow receiveShadow><latheGeometry args={[profile,32]}/>
      <meshStandardMaterial color="#e9e1ce" roughness={.36}/>
    </mesh>
    {[[-.09,.04,.12,"#9b633f"],[.07,-.075,-.34,"#50655b"],[.02,.15,-.55,"#c49d6b"]].map(([x,y,angle,color],i)=>
      <mesh key={i} position={[Number(x),Number(y),i===2?.15:.211]} rotation-z={Number(angle)} scale={[.039,.062,.012]}>
        <octahedronGeometry/><meshStandardMaterial color={String(color)}/>
      </mesh>)}
  </>;
}

export default function ShelfObjects({width, interactive}:{width:number; interactive:boolean}) {
  const {gl,camera,invalidate}=useThree();
  const root=useRef<Group>(null);
  const sim=useRef<{world:RAPIER.World; bodies:RAPIER.RigidBody[]} | null>(null);
  const drag=useRef<{id:number; index:number; local:Vector3; goal:Vector3} | null>(null);
  // The meshes and the physics world share the same shelf-local units.
  const scale=propScale * Math.min(1,width/7);
  const span=(width-.31)/scale;
  const accumulator=useRef(0);

  useEffect(()=>{
    let active=true;
    engine ??= RAPIER.init();
    engine.then(()=>{
      if (!active) return;
      const world=new RAPIER.World({x:0,y:-9.81,z:0});
      world.timestep=1/60;
      function barrier(x:number,y:number,halfWidth:number,halfHeight:number) {
        world.createCollider(RAPIER.ColliderDesc.cuboid(halfWidth,halfHeight,.8)
          .setTranslation(x,y,0).setFriction(.8));
      }
      barrier(0,-.1,span/2,.1);
      for(const side of [-1,1]) barrier(side*(span/2+.1),1,.1,1.2);
      const bodies=[...books,{w:.49,h:.68}].map(({w,h},i)=>{
        const x=i===3 ? span*.39 : -span/2+.37+i*.29;
        const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(x,h/2+.005,0).enabledTranslations(true,true,false)
          .enabledRotations(false,false,i!==3).setAngularDamping(.65).setLinearDamping(.65).setCcdEnabled(true));
        world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,.20).setFriction(.68).setRestitution(.015),body);
        return body;
      });
      sim.current={world,bodies};
      accumulator.current=1/60;
      invalidate();
    });
    return ()=>{
      active=false;
      sim.current?.world.free();
      sim.current=null;
      drag.current=null;
    };
  },[span,invalidate]);

  useEffect(()=>{
    if (!interactive) return;
    const cabinet=gl.domElement.closest<HTMLElement>(".cabinet");
    if(!cabinet) return;
    const ray=new Raycaster();
    const plane=new Plane(new Vector3(0,0,1),-frontZ);
    const cursor=new Vector2();
    const aim=(event:PointerEvent)=>{
      const rect=gl.domElement.getBoundingClientRect();
      cursor.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(cursor,camera);
    };
    const down=(event:PointerEvent)=>{
      if (!event.isPrimary || event.button!==0 || !root.current || !sim.current) return;
      aim(event);
      const hit=ray.intersectObjects(root.current.children,true)[0];
      if (!hit) return;
      let item=hit.object;
      while(item.parent && item.parent!==root.current) item=item.parent;
      const index=root.current.children.indexOf(item);
      const point=ray.ray.intersectPlane(plane,new Vector3());
      if(index<0 || !point) return;
      drag.current={id:event.pointerId,index,local:item.worldToLocal(point.clone()),goal:root.current.worldToLocal(point)};
      cabinet.setPointerCapture(event.pointerId);
      event.stopPropagation();
      event.preventDefault();
      invalidate();
    };
    const move=(event:PointerEvent)=>{
      const grip=drag.current;
      if (!grip || grip.id!==event.pointerId || !root.current) return;
      aim(event);
      const point=ray.ray.intersectPlane(plane,new Vector3());
      if(point){
        const goal=root.current.worldToLocal(point);
        goal.x=Math.max(-span/2,Math.min(span/2,goal.x));
        goal.y=Math.max(.02,Math.min(1.65,goal.y));
        grip.goal.copy(goal);
      }
      event.stopPropagation();
      invalidate();
    };
    const release=(event:PointerEvent)=>{
      if(drag.current?.id!==event.pointerId) return;
      drag.current=null;
      if(cabinet.hasPointerCapture(event.pointerId)) cabinet.releasePointerCapture(event.pointerId);
      invalidate();
    };
    cabinet.addEventListener("pointerdown",down,true);
    cabinet.addEventListener("pointermove",move,true);
    cabinet.addEventListener("pointerup",release,true);
    cabinet.addEventListener("lostpointercapture",release);
    cabinet.addEventListener("pointercancel",release,true);
    return ()=>{
      cabinet.removeEventListener("pointerdown",down,true);
      cabinet.removeEventListener("pointermove",move,true);
      cabinet.removeEventListener("pointerup",release,true);
      cabinet.removeEventListener("lostpointercapture",release);
      cabinet.removeEventListener("pointercancel",release,true);
    };
  },[gl,camera,span,invalidate,interactive]);

  useFrame((_,dt)=>{
    const physics=sim.current;
    if(!physics || !root.current) return;
    accumulator.current+=Math.min(dt,.08);
    while(accumulator.current>=1/60){
      const grip=drag.current;
      if(grip){
        const body=physics.bodies[grip.index];
        const rot=body.rotation(), pos=body.translation(), vel=body.linvel();
        const arm=grip.local.clone().applyQuaternion(rot);
        const point=arm.clone().add(pos);
        const omega=body.angvel().z;
        const impulse=grip.goal.clone().sub(point).multiplyScalar(115);
        impulse.x-=15*(vel.x-omega*arm.y);
        impulse.y-=15*(vel.y+omega*arm.x);
        impulse.z=0;
        impulse.clampLength(0,55).multiplyScalar(body.mass()/60);
        body.applyImpulseAtPoint(impulse,point,true);
      }
      physics.world.step();
      accumulator.current-=1/60;
    }
    physics.bodies.forEach((body,i)=>{
      const mesh=root.current!.children[i];
      mesh.position.copy(body.translation());
      mesh.quaternion.copy(body.rotation());
    });
    if(drag.current || physics.bodies.some(body=>!body.isSleeping())) invalidate();
  });
  return <group ref={root} position={[0,shelfY,frontZ]} scale={scale}>
    {books.map(book=><group key={book.color}><Book {...book}/></group>)}
    <group><Vase/></group>
  </group>;
}
