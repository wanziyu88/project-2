import { projectMembers } from "@/utils/projectMembers";
import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group } from "three";
import type { Companion, Member, Workspace, Task, Project } from "@/types";
import { MODULES as BOX_MODULES } from "./boxhouse/boxHouseConfig";
import { islandResidentPosition } from "./island/residentPositions";
import { cabinResidentPosition, CABIN_WORLD_SCALE, CABIN_WORLD_Y } from "./cabin/cabinIntegration";
import { stairSteps } from "./cabin/cabinLayout";
import { useCompanionUI } from "@/store/useCompanionUI";
import { CompanionBody } from "./CompanionBody";
import { threadKey } from "@/utils/companionConfig";
import { playPet } from "@/components/project/CompanionPanel";
import { companionOf, forestCompanion } from "@/utils/companion";
import { CURRENT_USER_ID } from "@/utils/personalProgress";
type Point = [number, number, number];

function targetForModule(project: Project, memberId: string, boxOpen: boolean): Point | undefined {
  if (project.sceneTemplate === "dollhouse") {
    const owner = project.boxHouseConstruction?.owners;
    if (owner?.shell === memberId) return boxOpen ? [0, 1.7, -1.7] : [0, .25, .15];
    if (owner?.furniture === memberId) return [-1.3, -.25, .5];
    if (owner?.details === memberId) return boxOpen ? [1.2, 1.35, -1.65] : [1.2, -.48, 1.95];
  } else if (project.sceneTemplate === "pond") {
    const owner = project.islandConstruction?.owners;
    if (owner?.water === memberId) return [2.04, -.34, 1.08];
    if (owner?.beach === memberId) return [-.44, -.23, 1.47];
    if (owner?.house === memberId) return [-.3, .55, -.35];
    if (owner?.palms === memberId) return [1.46, 1.5, -.71];
    if (owner?.details === memberId) return [1.8, -.16, .98];
  } else {
    const owner = project.cabinConstruction?.owners;
    const at = (x: number, y: number, z: number): Point =>
      [x * CABIN_WORLD_SCALE, y * CABIN_WORLD_SCALE + CABIN_WORLD_Y, z * CABIN_WORLD_SCALE];
    if (owner?.forest === memberId) return at(-.5, 2, -.55);
    if (owner?.stairs === memberId) {
      const tread = stairSteps[3];
      return at(tread.x, tread.top, tread.z);
    }
    if (owner?.house === memberId) return at(0, 2.8, .5);
    if (owner?.details === memberId) return at(-1.65, .45, .78);
  }
}

function Resident({
  member,
  pet,
  position,
  lookTarget,
  task,
  recent,
  onSelect,
  building,
  celebrating,
  grounded = false,
  animate = true,
  unread = false,
  frozen = false,
}: {
  member: Member;
  pet: Companion;
  position: Point;
  lookTarget?: Point;
  task?: string;
  recent?: string;
  onSelect: () => void;
  building: boolean;
  celebrating: boolean;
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
  const sleeping = !task && !building && !celebrating && !reacting;
  const [showSleepLetters, setShowSleepLetters] = useState(false);
  useEffect(() => {
    setShowSleepLetters(false);
    if (!sleeping) return;

    let timer: ReturnType<typeof setTimeout>;
    function scheduleNext() {
      timer = setTimeout(() => {
        setShowSleepLetters(true);
        timer = setTimeout(() => {
          setShowSleepLetters(false);
          scheduleNext();
        }, 1800);
      }, 2000 + Math.random() * 5000);
    }

    scheduleNext();
    return () => clearTimeout(timer);
  }, [sleeping]);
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
    lookTarget?.[0],
    lookTarget?.[2],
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
    const hopping = reacting || celebrating || building;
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
      position[1] + jump + (grounded ? squash * 0.18 : squash * 0.24)
        + (!reduced && task && !hopping ? Math.sin(t * 2.6) * .07 : 0),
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
    const facing = lookTarget
      ? Math.atan2(lookTarget[0] - resident.position.x, lookTarget[2] - resident.position.z)
      : 0;
    const pitch = lookTarget
      ? Math.atan2(resident.position.y - lookTarget[1], Math.hypot(
          lookTarget[0] - resident.position.x,
          lookTarget[2] - resident.position.z,
        ))
      : 0;
    const waveTurn = !reduced && reacting && action.action === "wave"
      ? Math.sin(t * 9) * 0.3
      : 0;
    resident.rotation.set(
      Math.max(-0.45, Math.min(0.45, pitch)),
      facing + waveTurn,
      resident.rotation.z,
      "YXZ",
    );
  });
  const state = celebrating
    ? "Celebrating"
    : building
      ? "Building"
      : task
        ? "Working"
        : "Resting";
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
      <CompanionBody pet={pet} sleeping={sleeping} />
      <Html position={[.31, .53, 0]} center zIndexRange={[9, 9]} style={{ pointerEvents: "none" }}>
        {sleeping && showSleepLetters && (
          <span className="resident-sleep" aria-label="Resting">z<span>z</span><span>z</span></span>
        )}
      </Html>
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
            unread ? `Unread messages from ${member.name}` : `Open messages for ${pet.name}`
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
                    pet: "I like spending time with you.",
                    feed: "Thanks for the treat!",
                    wave: "Let's make something today!",
                    celebrate: "Look what we made!",
                  }[action.action!]
                : state}
            </span>
            <span>{task || "No active tasks"}</span>
            {recent && <span>Latest deliverable: {recent}</span>}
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
          const task = tasks.find(t => t.assigneeId === m.id && t.status === "in_progress");
          const boxOwner = BOX_MODULES.findIndex(
            ({ id }) => project?.boxHouseConstruction?.owners[id] === m.id,
          );
          const boxSites: [number, number, number][] = [
            [-2.84, -0.73, 1.18],
            [-0.55, -0.73, boxOpen ? 2.08 : 2.42],
            [2.83, -0.73, 1.24],
          ];
          const boxModules: [number, number, number][] = boxOpen ? [
            [-2.33, .72, -.96],
            [-.62, .54, .57],
            [1.63, .86, .72],
          ] : [
            [-2.73, .21, .56],
            [-.64, .58, 2.06],
            [2.08, .36, 1.06],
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
              pet={m.id === CURRENT_USER_ID ? forestCompanion(companionOf(data, m)) : companionOf(data, m)}
              grounded={!!project}
              animate={animate}
              unread={unread}
              frozen={!!chatTarget}
              position={
                personal
                  ? [0.1, -0.02, 1.55]
                  : project &&
                      (project.sceneTemplate || "treehouse") === "treehouse"
                    ? cabinResidentPosition(project, m.id, i, !!task)
                    : project?.sceneTemplate === "dollhouse"
                      ? (task && boxOwner >= 0 ? boxModules[boxOwner] : boxSites[boxOwner < 0 ? i % 3 : boxOwner])
                      : project
                        ? islandResidentPosition(project, m.id, i, !!task)
                        : [
                            [-1.2, 2.4, 0.9, -2.5, 2.2][i % 5],
                            -0.02,
                            [1.7, 0.4, 1.8, -0.4, -1.3][i % 5],
                          ]
              }
              lookTarget={project && !personal ? targetForModule(project, m.id, !!boxOpen) : undefined}
              task={task?.title}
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
