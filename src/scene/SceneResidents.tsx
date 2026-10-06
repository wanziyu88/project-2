import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { Companion, Member, Workspace, Task } from "@/types";
import { useCompanionUI } from "@/store/useCompanionUI";
import { CompanionBody } from "./CompanionBody";
import { companionOf } from "@/utils/companion";
function Resident({
  member,
  pet,
  position,
  task,
  recent,
  onSelect,
  building,
  celebrating,
}: {
  member: Member;
  pet: Companion;
  position: [number, number, number];
  task?: string;
  recent?: string;
  onSelect: () => void;
  building: boolean;
  celebrating: boolean;
}) {
  const ref = useRef<Group>(null),
    start = useRef(0);
  const [hover, setHover] = useState(false);
  const [reacting, setReacting] = useState(false);
  const action = useCompanionUI();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (member.id !== "lin" || !action.serial) return;
    start.current = performance.now();
    setReacting(true);
    const t = setTimeout(() => setReacting(false), 2400);
    return () => clearTimeout(t);
  }, [action.serial, member.id]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y =
      position[1] +
      (reduced
        ? 0
        : reacting || celebrating
          ? Math.abs(Math.sin(t * 7)) * 0.18
          : Math.sin(t * 1.7 + position[0]) * 0.05);
    ref.current.rotation.z = reduced
      ? 0
      : reacting && action.action === "pet"
        ? Math.sin(t * 7) * 0.18
        : building
          ? Math.sin(t * 5) * 0.08
          : 0;
    ref.current.rotation.y = reduced
      ? 0
      : reacting && action.action === "celebrate"
        ? (performance.now() - start.current) / 300
        : reacting && action.action === "wave"
          ? Math.sin(t * 9) * 0.45
          : 0;
  });
  const state = celebrating
    ? "庆祝成果"
    : building
      ? "搬运与建设"
      : task
        ? "工作中"
        : "休息中";
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        setHover((v) => !v);
        onSelect();
      }}
    >
      <CompanionBody pet={pet} />
      {building && (
        <mesh position={[0.22, -0.05, 0.15]}>
          <boxGeometry args={[0.18, 0.16, 0.16]} />
          <meshStandardMaterial color="#dbb994" />
        </mesh>
      )}
      {reacting && action.action === "feed" && (
        <mesh position={[0, 0.02, 0.4]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#f1a6ca" />
        </mesh>
      )}
      {(hover || reacting) && (
        <Html position={[0, 0.7, 0]} center style={{ pointerEvents: "none" }}>
          <div className="companion-tooltip">
            <b>
              {pet.name} · {member.name}
            </b>
            <span>
              {reacting
                ? {
                    pet: "好喜欢这样陪着你",
                    feed: "谢谢你的小点心",
                    wave: "嗨，今天也一起加油",
                    celebrate: "每一份努力都闪闪发光",
                  }[action.action!]
                : state}
            </span>
            <span>{task || "暂时没有进行中的任务"}</span>
            {recent && <span>最近成果：{recent}</span>}
          </div>
        </Html>
      )}
    </group>
  );
}
export function SceneResidents({
  data,
  tasks,
  onSelect,
  building,
  celebrating,
}: {
  data: Workspace;
  tasks: Task[];
  onSelect: (id: string) => void;
  building: boolean;
  celebrating: string | null;
}) {
  return (
    <>
      {data.members.map((m, i) => {
        const recent = tasks
          .filter((t) => t.assigneeId === m.id)
          .flatMap((t) => t.deliverables)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        return (
          <Resident
            key={m.id}
            member={m}
            pet={companionOf(data, m)}
            position={[
              [-1.2, 2.4, 0.9, -2.5][i % 4],
              -0.02,
              [1.7, 0.4, 1.8, -0.4][i % 4],
            ]}
            task={
              tasks.find(
                (t) => t.assigneeId === m.id && t.status === "in_progress",
              )?.title
            }
            recent={recent?.name}
            onSelect={() => onSelect(m.id)}
            building={building}
            celebrating={celebrating === m.id}
          />
        );
      })}
    </>
  );
}
