import { projectMembers } from "@/utils/projectMembers";
import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { Companion, Member, Workspace, Task, Project } from "@/types";
import { islandResidentPosition } from "./island/residentPositions";
import { cabinResidentPosition } from "./cabin/cabinIntegration";
import { useCompanionUI } from "@/store/useCompanionUI";
import { CompanionBody } from "./CompanionBody";
import { companionOf } from "@/utils/companion";
import { CURRENT_USER_ID } from "@/utils/personalProgress";
function Resident({
  member,
  pet,
  position,
  task,
  recent,
  onSelect,
  building,
  celebrating,
  engineer = false,
  grounded = false,
  animate = true,
}: {
  member: Member;
  pet: Companion;
  position: [number, number, number];
  task?: string;
  recent?: string;
  onSelect: () => void;
  building: boolean;
  celebrating: boolean;
  engineer?: boolean;
  grounded?: boolean;
  animate?: boolean;
}) {
  const ref = useRef<Group>(null),
    start = useRef(0);
  const [hover, setHover] = useState(false);
  const [reacting, setReacting] = useState(false);
  const action = useCompanionUI();
  const reduced =
    !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    ref.current.position.x =
      position[0] +
      (engineer && !reduced && building ? Math.sin(t * 2) * 0.12 : 0);
    ref.current.position.y =
      position[1] +
      (reduced
        ? 0
        : reacting || celebrating
          ? Math.abs(Math.sin(t * 7)) * 0.18
          : grounded
            ? Math.abs(Math.sin(t * 1.7 + position[0])) * 0.025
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
      scale={grounded ? 0.75 : 1}
      name={`resident-${member.id}`}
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
      <CompanionBody pet={pet} engineer={engineer} />
      {engineer && !building && (
        <mesh position={[0.12, -0.05, 0.25]} rotation={[-0.4, 0, 0.1]}>
          <boxGeometry args={[0.25, 0.018, 0.18]} />
          <meshStandardMaterial color="#c3e5e3" />
        </mesh>
      )}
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
  personal = false,
  project,
  animate = true,
}: {
  data: Workspace;
  tasks: Task[];
  onSelect: (id: string) => void;
  building: boolean;
  celebrating: string | null;
  personal?: boolean;
  project?: Project;
  animate?: boolean;
}) {
  return (
    <>
      {projectMembers(project, data.members)
        .filter((m) => !personal || m.id === CURRENT_USER_ID)
        .map((m, i) => {
          const recent = tasks
            .filter((t) => t.assigneeId === m.id)
            .flatMap((t) => t.deliverables)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          return (
            <Resident
              key={m.id}
              member={m}
              pet={companionOf(data, m)}
              engineer={personal}
              grounded={!!project}
              animate={animate}
              position={
                personal
                  ? [0.1, -0.02, 1.55]
                  : project &&
                      (project.sceneTemplate || "treehouse") === "treehouse"
                    ? cabinResidentPosition(project, m.id, i)
                    : project?.sceneTemplate === "dollhouse"
                      ? ([
                          [-3.05, -0.02, 1.25],
                          [0.2, -0.02, 2.55],
                          [3.05, -0.02, 0.65],
                        ][i] as [number, number, number])
                      : project
                        ? islandResidentPosition(project, m.id, i)
                        : [
                            [-1.2, 2.4, 0.9, -2.5, 2.2][i % 5],
                            -0.02,
                            [1.7, 0.4, 1.8, -0.4, -1.3][i % 5],
                          ]
              }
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
