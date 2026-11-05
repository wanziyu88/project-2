import { projectMembers } from "@/utils/projectMembers";
import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { Companion, Member, Workspace, Task, Project } from "@/types";
import { MODULES as BOX_MODULES } from "./boxhouse/boxHouseConfig";
import { islandResidentPosition } from "./island/residentPositions";
import { cabinResidentPosition } from "./cabin/cabinIntegration";
import { useCompanionUI } from "@/store/useCompanionUI";
import { CompanionBody } from "./CompanionBody";
import { threadKey } from "@/utils/companionConfig";
import { playPet } from "@/components/project/CompanionPanel";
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
  unread = false,
  frozen = false,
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
  unread?: boolean;
  frozen?: boolean;
}) {
  const ref = useRef<Group>(null),
    start = useRef(0);
  const [hover, setHover] = useState(false);
  const [reacting, setReacting] = useState(false);
  const action = useCompanionUI();
  const invalidate = useThree((state) => state.invalidate);
  const click = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phase = useRef(0);
  useEffect(
    () => () => {
      if (click.current) clearTimeout(click.current);
    },
    [],
  );
  useEffect(() => {
    invalidate();
  }, [
    invalidate,
    action.serial,
    frozen,
    task,
    position[0],
    position[1],
    position[2],
  ]);
  const reduced =
    !animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    if (member.id !== action.memberId || !action.serial) return;
    start.current = performance.now();
    setReacting(true);
    const t = setTimeout(() => setReacting(false), 2400);
    return () => clearTimeout(t);
  }, [action.serial, action.memberId, member.id]);
  useFrame((_, delta) => {
    const resident = ref.current;
    if (!resident || frozen) return;
    if (!reduced) {
      phase.current += Math.min(delta, 0.05);
      invalidate();
    }
    const t = phase.current + position[0];
    const diameter = 0.48;
    const hopping = !!task || reacting || celebrating;
    const wave = Math.max(
      0,
      Math.sin(((((t % 1.12) + 1.12) % 1.12) / 1.12) * Math.PI * 2),
    );
    const jump = reduced || !hopping ? 0 : wave * 0.22 * diameter;
    const squash =
      reduced || !hopping
        ? 0
        : wave > 0
          ? wave * 0.1
          : -0.1 * Math.max(0, Math.sin((-t / 1.12) * Math.PI * 2));
    resident.position.set(
      position[0] +
        (reduced || hopping ? 0 : Math.sin(t * 2) * 0.06 * diameter),
      position[1] + jump + (grounded ? squash * 0.18 : squash * 0.24),
      position[2],
    );
    const base = grounded ? 0.75 : 1;
    resident.scale.set(
      base * (1 - squash * 0.6),
      base * (1 + squash),
      base * (1 - squash * 0.6),
    );
    resident.rotation.z = reduced
      ? 0
      : reacting && action.action === "pet"
        ? Math.sin(t * 9) * 0.13
        : 0;
    resident.rotation.y = reduced
      ? 0
      : reacting && action.action === "wave"
        ? Math.sin(t * 9) * 0.3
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
        if (click.current) {
          clearTimeout(click.current);
          click.current = null;
          playPet("pet", member.id === CURRENT_USER_ID, member.id);
          return;
        }
        click.current = setTimeout(() => {
          click.current = null;
          onSelect();
        }, 280);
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
      <Html
        position={[0, 0.62, 0]}
        center
        occlude={unread}
        zIndexRange={[8, 1]}
      >
        <button
          type="button"
          className={unread && !frozen ? "pet-unread" : "pet-scene-access"}
          aria-label={
            unread ? `${member.name}的未读留言` : `打开${pet.name}的留言`
          }
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
        >
          {unread ? "•••" : pet.name}
        </button>
      </Html>
      {(hover || reacting) && !unread && (
        <Html
          position={[0, 0.7, 0]}
          center
          zIndexRange={[8, 1]}
          style={{ pointerEvents: "none" }}
        >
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
  chatTarget,
  boxOpen = true,
  animate = true,
}: {
  data: Workspace;
  tasks: Task[];
  onSelect: (id: string) => void;
  building: boolean;
  celebrating: string | null;
  personal?: boolean;
  project?: Project;
  chatTarget?: string;
  boxOpen?: boolean;
  animate?: boolean;
}) {
  return (
    <>
      {projectMembers(project, data.members)
        .filter((m) => !personal || m.id === CURRENT_USER_ID)
        .map((m, i) => {
          const boxOwner = BOX_MODULES.findIndex(
            ({ id }) => project?.boxHouseConstruction?.owners[id] === m.id,
          );
          const boxSites: [number, number, number][] = [
            [-2.84, -0.73, 1.18],
            [-0.55, -0.73, boxOpen ? 2.08 : 2.42],
            [2.83, -0.73, 1.24],
          ];
          const recent = tasks
            .filter((t) => t.assigneeId === m.id)
            .flatMap((t) => t.deliverables)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          const thread =
            project && data.petThreads?.[threadKey(project.id, m.id)];
          const unread =
            !!thread &&
            thread.messages
              .slice(thread.read)
              .some((message) => message.from === m.id);
          return (
            <Resident
              key={m.id}
              member={m}
              pet={companionOf(data, m)}
              engineer={personal}
              grounded={!!project}
              animate={animate}
              unread={unread}
              frozen={!!chatTarget}
              position={
                personal
                  ? [0.1, -0.02, 1.55]
                  : project &&
                      (project.sceneTemplate || "treehouse") === "treehouse"
                    ? cabinResidentPosition(project, m.id, i)
                    : project?.sceneTemplate === "dollhouse"
                      ? boxSites[boxOwner < 0 ? i % 3 : boxOwner]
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
