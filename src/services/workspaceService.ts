import {
  migrateConstruction,
  syncConstruction,
} from "@/utils/syncConstruction";
import { syncPersonalForest } from "@/utils/personalForest";
import { forestMemoryRevision } from "@/scene/forest/forestMemoryRevisions";
import type { ForestMemory } from "@/scene/forest/forestState";
import {
  advanceBoxHouse,
  migrateBoxHouse,
  boxHouseMembers,
  hasValidBoxHouseConstruction,
} from "@/utils/boxHouseProgress";
import {
  MODULES as BOX_MODULES,
  NODES as BOX_NODES,
} from "@/scene/boxhouse/boxHouseConfig";
import { useSyncExternalStore } from "react";
import { englishWorkspace } from "./englishWorkspace";
import type {
  Workspace,
  Task,
  Deliverable,
  Project,
  Companion,
  SceneTemplate,
} from "@/types";
import { migrateCalendar } from "./calendarMigration";
import { assignCalendarColors } from "@/utils/calendarColors";
import { createSeed } from "./seed";
import { progressOf } from "@/utils/progress";
import { sceneConfig, sceneTeamSize } from "@/scene/sceneConfig";
import { emptyCare, feedingCost, localDay, onlineGoalSeconds, presets, shapes, threadKey } from "@/utils/companionConfig";
import { companionOf } from "@/utils/companion";
import { personalProgress } from "@/utils/personalProgress";
import {
  advanceIsland,
  createIslandConstruction,
  FIFTH_MEMBER,
  validCompletion,
  hasValidIslandConstruction,
} from "@/utils/islandProgress";
import { MODULES, NODES } from "@/scene/island/islandConfig";
import {
  advanceCabin,
  migrateCabin,
  hasValidCabinConstruction,
} from "@/utils/cabinProgress";
import { projectMembers } from "@/utils/projectMembers";
import { CABIN_COPY, CABIN_NODES } from "@/scene/cabin/cabinState";
import {
  ensureScenePresets,
  refreshDemoNames,
  legacyDemoProjectName,
  hasLegacyDemoProject,
  presetBackupKey,
  schedulePreviouslyUndatedPresetTasks,
  upgradeDemoProjects,
  hasAllScenePresets,
  WORKSPACE_REVISION,
} from "./scenePresets";
const KEY = "gridtogether-demo-v1";
const dateValidationProjectId = "462930ca-a2b4-423d-b85e-605f54eb508d";
const listeners = new Set<() => void>();
let loadWarning = "";
function load(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const value = JSON.parse(raw);
      if (
        value.version === 1 &&
        Array.isArray(value.tasks) &&
        Array.isArray(value.projects) &&
        value.members?.length
      ) {
        const dateValidationProject = value.projects.find(
          (project: Project) => project.id === dateValidationProjectId && !project.archived,
        );
        if (dateValidationProject) dateValidationProject.archived = true;
        if (!value.schemaRevision) {
          try {
            localStorage.setItem("gridtogether-before-immersive", raw);
          } catch {
            loadWarning =
              "Existing data loaded, but browser storage is too low for a backup. Export your data first.";
          }
        }
        for (const project of value.projects.filter(
          (p: Project) => !p.archived,
        )) {
          project.sceneTemplate ??= "treehouse";
          project.sceneStage ??= progressOf(
            value.tasks.filter((t: Task) => t.projectId === project.id),
          ).stage;
        }
        const cityMigration = !value.personalScenes || value.schemaRevision < 3;
        const forestMigration = !value.forestMemories;
        if (forestMigration) {
          try {
            if (!localStorage.getItem("gridtogether-before-personal-forest"))
              localStorage.setItem("gridtogether-before-personal-forest", raw);
          } catch {
            loadWarning = "Couldn't back up the forest. Export your local data first.";
          }
        }
        const migration =
          Boolean(dateValidationProject) ||
          value.projects.some((p: Project) => !p.calendarColor) ||
          value.sceneProgressRevision !== 1 ||
          value.calendarRevision !== 2 ||
          forestMigration ||
          cityMigration ||
          !value.rewardedTaskIds ||
          value.schemaRevision < WORKSPACE_REVISION || !value.petRevision ||
          !hasAllScenePresets(value) ||
          value.projects.some(
            (p: Project) =>
              (p.sceneTemplate || "treehouse") === "treehouse" &&
              (!hasValidCabinConstruction(p, value.members) ||
                value.tasks.some(
                  (t: Task) =>
                    t.projectId === p.id &&
                    !projectMembers(p, value.members).some(
                      (m) => m.id === t.assigneeId,
                    ),
                )),
          ) ||
          value.projects.some(
            (p: Project) =>
              p.sceneTemplate === "dollhouse" &&
              (!hasValidBoxHouseConstruction(p, value.members) ||
                value.tasks.some(
                  (t: Task) =>
                    t.projectId === p.id &&
                    !boxHouseMembers(p, value.members).some(
                      (m) => m.id === t.assigneeId,
                    ),
                )),
          ) ||
          new Set(value.members.map((m: { id: string }) => m.id)).size < 5 ||
          value.projects.some(
            (p: Project) =>
              p.sceneTemplate === "pond" &&
              !hasValidIslandConstruction(p, value.members),
          );
        if (cityMigration) {
          try {
            localStorage.setItem("gridtogether-before-personal-city", raw);
          } catch {
            loadWarning =
              "Existing data loaded, but the backup couldn't be saved. Export your local data first.";
          }
        }
        if (migration) {
          try {
            if (!localStorage.getItem("gridtogether-before-yefeng-isle"))
              localStorage.setItem("gridtogether-before-yefeng-isle", raw);
          } catch {
            loadWarning =
              "Couldn't back up Palm Isle. Export your local data first.";
          }
        }
        if (
          migration &&
          value.projects.some((p: Project) => p.sceneTemplate === "dollhouse")
        ) {
          try {
            if (!localStorage.getItem("gridtogether-before-fangcun"))
              localStorage.setItem("gridtogether-before-fangcun", raw);
          } catch {
            loadWarning =
              "Couldn't back up Pocket House. Export your local data first.";
          }
        }
        if (
          migration &&
          value.projects.some(
            (p: Project) => (p.sceneTemplate || "treehouse") === "treehouse",
          )
        ) {
          try {
            if (!localStorage.getItem("gridtogether-before-fengmian-valley"))
              localStorage.setItem("gridtogether-before-fengmian-valley", raw);
          } catch {
            loadWarning =
              "Couldn't back up Maple Hollow. Export your local data first.";
          }
        }
        if (!hasAllScenePresets(value)) {
          try {
            if (!localStorage.getItem("gridtogether-before-scene-presets"))
              localStorage.setItem("gridtogether-before-scene-presets", raw);
          } catch {
            loadWarning =
              "Couldn't back up the workspace before restoring demo projects. Export your local data first.";
          }
        }
        if (value.calendarRevision !== 2) {
          try {
            localStorage.setItem("gridtogether-before-calendar", raw);
          } catch {
            loadWarning = "Couldn't back up the calendar. Your existing data is intact.";
          }
        }
        if (value.sceneProgressRevision !== 1) {
          try {
            localStorage.setItem(
              "gridtogether-before-scene-progress-sync",
              raw,
            );
          } catch {
            loadWarning = "Couldn't back up scene progress. Your existing data is intact.";
          }
        }
        let upgradeRoster = true;
        if ((value.schemaRevision ?? 0) < WORKSPACE_REVISION && hasLegacyDemoProject(value)) {
          try {
            if (!localStorage.getItem(presetBackupKey)) localStorage.setItem(presetBackupKey, raw);
          } catch {
            upgradeRoster = false;
            loadWarning = "Couldn't back up the project presets. Your existing tasks are intact.";
          }
        }
        const normalized = normalize(value, upgradeRoster);
        if (migration) {
          try {
            localStorage.setItem(KEY, JSON.stringify(normalized));
          } catch {
            loadWarning =
              "Upgrade not saved. Free up browser storage and try again.";
          }
        }
        return normalized;
      }
      throw Error("invalid");
    }
  } catch {
    loadWarning = "Couldn't read local data. The workspace is showing a demo.";
  }
  const initial = normalize(createSeed());
  if (!loadWarning) {
    try {
      localStorage.setItem(KEY, JSON.stringify(initial));
    } catch {
      loadWarning =
        "Demo projects loaded. Check browser storage before making changes.";
    }
  }
  return initial;
}
function normalize(value: Workspace, upgradeRoster = true) {
  if ((value.schemaRevision ?? 0) < 10) {
    for (const pet of Object.values(value.companions ?? {})) {
      const legacyShape: string | undefined = pet.shape;
      if (legacyShape === "cloud" || legacyShape === "jelly") pet.shape = "star";
    }
  }
  const freshPet = !value.companions;
  if (!value.petRevision && !freshPet) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw && !localStorage.getItem(KEY + "-before-pets"))
        localStorage.setItem(KEY + "-before-pets", raw);
    } catch { /* Keep loading the original workspace. */ }
  }
  value.petRevision = 1;
  value.petCare ??= { ...emptyCare(), ...(freshPet ? { points: 10, food: 1 } : {}) };
  value.petThreads ??= {};
  if (new Set(value.members.map((m) => m.id)).size < 5) {
    const candidates = [FIFTH_MEMBER, ...createSeed().members];
    for (const member of candidates) {
      if (new Set(value.members.map((m) => m.id)).size >= 5) break;
      if (!value.members.some((m) => m.id === member.id))
        value.members.push(structuredClone(member));
    }
  }
  for (const project of value.projects.filter((p: Project) => !p.archived))
    project.sceneTemplate ??= "treehouse";
  value.companions ??= {};
  value.personalScenes ??= {};
  for (const member of value.members) {
    value.companions[member.id] ??= companionOf(value, member);
    value.personalScenes[member.id] ??= {
      stage: personalProgress(value, member.id).stage,
      completionSerial: 0,
    };
  }
  value.rewardedTaskIds ??= [
    ...new Set([
      ...value.tasks.filter(validCompletion).map((t) => t.id),
      ...Object.values(value.companions).flatMap((p) => p.completedTaskIds),
    ]),
  ];
  for (const project of value.projects.filter((p: Project) => !p.archived)) {
    if (project.sceneTemplate !== "pond") continue;
    const saved = project.islandConstruction;
    const validOwners = hasValidIslandConstruction(project, value.members);
    if (saved && !validOwners)
      loadWarning =
        "Missing or duplicate Palm Isle assignments were repaired. Review Scene & Progress.";
    project.islandConstruction = createIslandConstruction(
      project,
      value.tasks,
      value.members,
    );
    if (project.name === "池塘生态 · 体验项目")
      project.name = "椰风屿 · 体验项目";
  }
  if (
    (value.schemaRevision || 0) < 4 &&
    value.projects.some((p) => p.sceneTemplate === "pond") &&
    !loadWarning
  )
    loadWarning = "Palm Isle is now up to date with team deliverables.";
  for (const project of value.projects.filter((p: Project) => !p.archived))
    if (project.sceneTemplate === "dollhouse")
      migrateBoxHouse(project, value.tasks, value.members);
  for (const project of value.projects.filter((p: Project) => !p.archived))
    if (project.sceneTemplate === "treehouse")
      migrateCabin(project, value.tasks, value.members);
  ensureScenePresets(value);
  refreshDemoNames(value);
  if (upgradeRoster && (value.schemaRevision ?? 0) < 13)
    upgradeDemoProjects(value);
  if (value.schemaRevision === 13) schedulePreviouslyUndatedPresetTasks(value);
  for (const member of value.members) {
    const pet = value.companions[member.id];
    if (!shapes.some(([id]) => id === pet.shape))
      pet.shape = pet.shape == null ? presets[member.id]?.[0] ?? "round" : "round";
  }
  for (const project of value.projects.filter((item) =>
    !item.archived && (item.id === "sprout" || /^demo-(treehouse|dollhouse|pond)(?:-\d+)?$/.test(item.id)),
  )) {
    const peer = projectMembers(project, value.members).find((member) => member.id !== "lin");
    if (!peer) continue;
    value.petThreads[threadKey(project.id, peer.id)] ??= {
      read: 1,
      messages: [
        { id: "hello", from: "lin", text: "今天也一起把小世界建好吧。", at: "2026-11-05T01:00:00Z" },
        { id: "reply", from: peer.id, text: "好呀！有空来看看我负责的地方。", at: "2026-11-05T01:05:00Z" },
      ],
    };
  }
  migrateCalendar(value);
  assignCalendarColors(value.projects);
  migrateConstruction(value);
  if (upgradeRoster) value.schemaRevision = WORKSPACE_REVISION;
  syncPersonalForest(value);
  for (const record of value.forestMemories?.lin ?? []) {
    const revision = forestMemoryRevision(record.taskId, record.taskTitle);
    if (revision) record.taskTitle = revision[1];
  }
  return value;
}
function careFor(next: Workspace): NonNullable<Workspace["petCare"]> {
  const care = (next.petCare ??= emptyCare());
  const day = localDay();
  if (day > care.day) Object.assign(care, { day, seconds: 0, pets: 0, feeds: 0 });
  return care;
}

let data = load();
function pointsSnapshot(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Workspace;
      if (saved.version === 1 && saved.schemaRevision === data.schemaRevision &&
          Array.isArray(saved.projects) && Array.isArray(saved.tasks)) return saved;
    }
  } catch {
    // Use the recovered workspace already loaded in memory.
  }
  return structuredClone(data);
}
if (typeof window !== "undefined") window.addEventListener("storage", (event) => {
  if (event.key !== KEY || !event.newValue) return;
  try {
    const next = JSON.parse(event.newValue) as Workspace;
    if (next.version !== 1 || !Array.isArray(next.projects)) return;
    data = next;
    listeners.forEach((listener) => listener());
  } catch { /* Keep the current readable snapshot. */ }
});
function commit(next: Workspace, sync = true) {
  assignCalendarColors(next.projects);
  if (sync) {
    syncConstruction(next);
    syncPersonalForest(next);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw Error("Browser storage is full. Changes weren't saved. Export your data first.");
  }
  data = next;
  listeners.forEach((fn) => fn());
}
function activity(
  next: Workspace,
  projectId: string,
  memberId: string,
  text: string,
) {
  next.activities.unshift({
    id: crypto.randomUUID(),
    projectId,
    memberId,
    text,
    createdAt: new Date().toISOString(),
  });
}
function finishTask(next: Workspace, task: Task) {
  task.completedAt ??= new Date().toISOString();
  const project = next.projects.find((p) => p.id === task.projectId)!;
  if (!validCompletion(task)) throw Error("Submit a valid deliverable before completing the task.");
  if (next.rewardedTaskIds!.includes(task.id)) {
    activity(
      next,
      task.projectId,
      task.assigneeId,
      `确认完成「${task.title}」`,
    );
    return;
  }
  next.rewardedTaskIds!.push(task.id);
  activity(
    next,
    task.projectId,
    task.assigneeId,
    `提交成果并完成「${task.title}」`,
  );
  const before = project.sceneStage;
  const after = progressOf(
    next.tasks.filter((t) => t.projectId === project.id),
    project.sceneTemplate,
  );
  project.sceneStage = Math.max(before, after.stage);
  const pet = next.companions![task.assigneeId];
  if (pet && !pet.completedTaskIds.includes(task.id))
    pet.completedTaskIds.push(task.id);
  const city = next.personalScenes![task.assigneeId];
  if (city) {
    city.stage = Math.max(
      city.stage,
      personalProgress(next, task.assigneeId).stage,
    );
    city.completionSerial += 1;
  }
  if (project.sceneTemplate === "pond") {
    for (const id of advanceIsland(project, next.tasks, task.assigneeId)) {
      const module = MODULES.find((m) => m.id === id)!;
      const index = NODES.indexOf(project.islandConstruction!.built[id]);
      activity(
        next,
        project.id,
        task.assigneeId,
        `解锁阶段 · ${module.name} · ${module.stages[index]}`,
      );
    }
  } else if (project.sceneTemplate === "dollhouse") {
    for (const id of advanceBoxHouse(project, next.tasks, task.assigneeId)) {
      const module = BOX_MODULES.find((m) => m.id === id)!;
      const index = BOX_NODES.indexOf(
        project.boxHouseConstruction!.built[id] as (typeof BOX_NODES)[number],
      );
      activity(
        next,
        project.id,
        task.assigneeId,
        `解锁阶段 · ${module.name} · ${module.stages[index]}`,
      );
    }
  } else if (project.sceneTemplate === "treehouse") {
    for (const id of advanceCabin(project, next.tasks, task.assigneeId)) {
      const index = CABIN_NODES.indexOf(
        project.cabinConstruction!.built[id] as (typeof CABIN_NODES)[number],
      );
      activity(
        next,
        project.id,
        task.assigneeId,
        `解锁阶段 · ${CABIN_COPY[id].name} · ${CABIN_COPY[id].states[index]}`,
      );
    }
  } else if (after.stage > before) {
    activity(
      next,
      project.id,
      task.assigneeId,
      `解锁阶段 · ${sceneConfig[project.sceneTemplate || "treehouse"].stages[after.stage]}`,
    );
  }
}
const englishSnapshots = new WeakMap<Workspace, Workspace>();

function displaySnapshot() {
  let snapshot = englishSnapshots.get(data);
  if (!snapshot) {
    snapshot = englishWorkspace(data);
    englishSnapshots.set(data, snapshot);
  }
  return snapshot;
}

export function useWorkspace() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    displaySnapshot,
  );
}
export const workspaceService = {
  getSnapshot: () => structuredClone(data),
  getLoadWarning: () => loadWarning,
  saveForestRecords(records: ForestMemory[]) {
    const before = data.forestMemories?.lin ?? [];
    if (
      records.length !== before.length ||
      records.some(
        (r, i) =>
          r.id !== before[i].id || ![1, 2, 3, 4, 5].includes(r.impact ?? 3),
      )
    )
      throw Error("This forest record is invalid.");
    const next = structuredClone(data);
    next.forestMemories!.lin = before.map((r, i) => ({
      ...r,
      impact: records[i].impact ?? 3,
    }));
    commit(next);
  },
  saveTask(task: Task) {
    if (
      task.scheduleStart &&
      task.scheduleEnd &&
      task.scheduleEnd < task.scheduleStart
    )
      throw Error("End date must be on or after the start date.");
    const next = structuredClone(data);
    if (!next.projects.some((p) => p.id === task.projectId))
      throw Error("Choose a project for the task.");
    if (!next.members.some((m) => m.id === task.assigneeId))
      throw Error("Choose a valid assignee.");
    const project = next.projects.find((p) => p.id === task.projectId)!;
    if (
      !projectMembers(project, next.members).some(
        (m) => m.id === task.assigneeId,
      )
    )
      throw Error(
        project.membership
          ? "Choose a member who has joined the project."
          : project.sceneTemplate === "treehouse"
          ? "Choose one of the four Maple Hollow members."
          : "Choose one of the three Pocket House members.",
      );
    const idx = next.tasks.findIndex((t) => t.id === task.id);
    if (task.status === "done" && !task.deliverables.length)
      throw Error("Submit a deliverable before completing the task.");
    const newlyDone =
      task.status === "done" && (idx < 0 || next.tasks[idx].status !== "done");
    if (idx < 0) {
      next.tasks.push(task);
      activity(
        next,
        task.projectId,
        task.assigneeId,
        `创建任务「${task.title}」`,
      );
    } else next.tasks[idx] = task;
    if (newlyDone) finishTask(next, task);
    commit(next);
  },
  setStatus(id: string, status: Task["status"]) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    if (status === "done" && !t.deliverables.length)
      throw Error("Submit a deliverable before completing the task.");
    const newlyDone = status === "done" && t.status !== "done";
    t.status = status;
    if (newlyDone) finishTask(next, t);
    else
      activity(
        next,
        t.projectId,
        t.assigneeId,
        `${status === "in_progress" ? "开始任务" : "更新任务"}「${t.title}」`,
      );
    commit(next);
  },
  completeTask(id: string, deliverable: Deliverable) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    if (t.status === "done") throw Error("This task is already complete.");
    if (!deliverable.content.trim()) throw Error("Enter a deliverable.");
    if (
      deliverable.type === "link" &&
      !/^https?:\/\//i.test(deliverable.content)
    )
      throw Error("The deliverable URL must start with http:// or https://.");
    t.deliverables.push(deliverable);
    t.status = "done";
    finishTask(next, t);
    commit(next);
  },
  deleteTask(id: string) {
    const next = structuredClone(data);
    const t = next.tasks.find((t) => t.id === id)!;
    next.tasks = next.tasks.filter((t) => t.id !== id);
    activity(next, t.projectId, t.assigneeId, `删除任务「${t.title}」`);
    commit(next);
  },
  addComment(id: string, text: string) {
    const next = structuredClone(data);
    next.tasks
      .find((t) => t.id === id)!
      .comments.push({ id: crypto.randomUUID(), text, author: "林小满" });
    commit(next);
  },
  createProject(project: Project, invitedMemberIds?: string[]) {
    const next = structuredClone(data);
    const created: Project = {
      ...project,
      sceneTemplate: project.sceneTemplate || "treehouse",
    };
    let participants = next.members;
    if (invitedMemberIds) {
      const creatorId = "lin";
      const ids = [...new Set(invitedMemberIds)];
      const teamSize = sceneTeamSize[created.sceneTemplate!];
      if (ids.length !== teamSize - 1 ||
          ids.some(id => id === creatorId || !next.members.some(member => member.id === id))) {
        throw Error(`This scene requires ${teamSize} people. Select ${teamSize - 1} teammates.`);
      }
      const owner = next.members.find(member => member.id === creatorId);
      if (!owner) throw Error("Your account couldn't be found.");
      created.membership = {
        creatorId,
        invitations: ids.map(memberId => ({ id: crypto.randomUUID(), memberId })),
      };
      participants = [owner, ...ids.map(id => next.members.find(member => member.id === id)!)];
    }
    if (created.sceneTemplate === "pond")
      created.islandConstruction = createIslandConstruction(
        created,
        [],
        participants,
      );
    if (created.sceneTemplate === "dollhouse")
      migrateBoxHouse(created, [], participants);
    if (created.sceneTemplate === "treehouse")
      migrateCabin(created, [], participants);
    next.projects.push(created);
    activity(next, project.id, "lin", `创建项目「${project.name}」`);
    commit(next);
  },
  acceptProjectInvitation(id: string) {
    const next = structuredClone(data);
    const project = next.projects.find(item =>
      !item.archived && item.membership?.invitations.some(invite => invite.id === id));
    const invitation = project?.membership?.invitations.find(invite => invite.id === id);
    if (!project || !invitation || !next.members.some(member => member.id === invitation.memberId)) {
      throw Error("Invite not found, or the project was archived.");
    }
    if (!invitation.acceptedAt) {
      invitation.acceptedAt = new Date().toISOString();
      activity(next, project.id, invitation.memberId, "接受邀请并加入团队");
      commit(next, false);
    }
    return { projectId: project.id, memberId: invitation.memberId };
  },
  saveMemberFeedback(projectId: string, reviewerId: string, memberId: string, score: number) {
    const next = structuredClone(data);
    const project = next.projects.find(item => !item.archived && item.id === projectId);
    const allowed = project ? projectMembers(project, next.members).map(member => member.id) : [];
    if (reviewerId === memberId || !allowed.includes(reviewerId) || !allowed.includes(memberId) ||
        !Number.isInteger(score) || score < 1 || score > 5) {
      throw Error("Select another teammate and choose a rating from 1 to 5.");
    }
    const feedback = (next.memberFeedback ??= []);
    const existing = feedback.find(item => item.projectId === projectId &&
      item.reviewerId === reviewerId && item.memberId === memberId);
    const updatedAt = new Date().toISOString();
    if (existing) Object.assign(existing, { score, updatedAt });
    else feedback.push({ projectId, reviewerId, memberId, score, updatedAt });
    commit(next, false);
  },
  createSceneDemo(template: SceneTemplate) {
    const id = `demo-${template}`;
    if (data.projects.some((p) => p.id === id)) return id;
    const next = structuredClone(data),
      seed = createSeed();
    const sampleTasks = seed.tasks.map((t) => ({
      ...t,
      id: `${id}-${t.id}`,
      projectId: id,
      deliverables: t.deliverables.map((d) => ({ ...d, id: `${id}-${d.id}` })),
    }));
    const created: Project = {
      ...seed.projects[0],
      id,
      name: legacyDemoProjectName(template),
      sceneTemplate: template,
      sceneStage: progressOf(sampleTasks, template).stage,
    };
    if (template === "pond")
      created.islandConstruction = createIslandConstruction(
        created,
        sampleTasks,
        next.members,
      );
    if (template === "dollhouse")
      migrateBoxHouse(created, sampleTasks, next.members);
    if (created.sceneTemplate === "treehouse")
      migrateCabin(created, sampleTasks, next.members);
    next.projects.push(created);
    next.tasks.push(...sampleTasks);
    upgradeDemoProjects(next, [created]);
    next.rewardedTaskIds!.push(
      ...sampleTasks.filter(validCompletion).map((t) => t.id),
    );
    activity(next, id, "lin", `创建体验项目「${created.name}」`);
    commit(next);
    return id;
  },
  customize(projectId: string, memberId: string, color: string) {
    const next = structuredClone(data);
    if (
      !next.tasks.some(
        (t) =>
          t.projectId === projectId &&
          t.assigneeId === memberId &&
          t.status === "done" &&
          t.deliverables.length,
      )
    )
      throw Error("Complete one assigned task with a deliverable to unlock customization.");
    next.projects.find((p) => p.id === projectId)!.colors[memberId] = color;
    activity(next, projectId, memberId, "更新场景部件颜色");
    commit(next);
  },
  saveCompanion(
    memberId: string,
    changes: Pick<Companion, "name" | "color" | "accessory" | "shape">,
  ) {
    if (memberId !== "lin") throw Error("You can only edit your own companion.");
    if (!changes.name.trim() || changes.name.trim().length > 16)
      throw Error("Enter a name between 1 and 16 characters.");
    if (!/^#[a-f0-9]{6}$/i.test(changes.color)) throw Error("Choose a valid color.");
    const next = structuredClone(data);
    const pet = next.companions![memberId];
    if (!["none", "hat", "ears", "halo"].includes(changes.accessory))
      throw Error("That accessory isn't available.");
    if (changes.accessory === "halo" && pet.completedTaskIds.length < 3)
      throw Error("Complete three different tasks with deliverables to unlock the halo.");
    if (changes.shape && !shapes.some(([id]) => id === changes.shape)) throw Error("That shape isn't available.");
    Object.assign(pet, { ...changes, shape: changes.shape ?? pet.shape, name: changes.name.trim(), forestAppearanceSet: true });
    commit(next, false);
  },
  petCompanion() {
    const next = structuredClone(data);
    next.companions!.lin.petted = true;
    const care = careFor(next);
    if (!care.pets && care.day === localDay()) {
      care.pets++;
      care.xp = Math.min(200, care.xp + 5);
    }
    commit(next, false);
  },
  awardDailyLogin() {
    const next = pointsSnapshot();
    const care = careFor(next);
    const day = localDay();
    if (care.day !== day || (care.loginDay && care.loginDay >= day)) return;
    care.loginDay = day;
    care.points += 10 + care.food * feedingCost;
    care.food = 0;
    commit(next, false);
  },
  awardForestInteraction() {
    const next = pointsSnapshot();
    const care = careFor(next);
    const day = localDay();
    if (care.day !== day || (care.forestInteractionDay && care.forestInteractionDay >= day)) return;
    care.forestInteractionDay = day;
    care.points += 5;
    commit(next, false);
  },
  feedCompanion(payWithPoints = false) {
    const next = payWithPoints ? pointsSnapshot() : structuredClone(data);
    const care = careFor(next);
    if (care.xp >= 200) throw Error("Maximum level reached. Your treat was saved.");
    if (care.day !== localDay() || care.feeds >= 2) throw Error("Daily feeding limit reached.");
    if (payWithPoints) {
      if (care.points < feedingCost) throw Error("Not enough points.");
      care.points -= feedingCost;
    } else {
      if (care.food < 1) throw Error("Redeem a treat first.");
      care.food--;
    }
    care.feeds++;
    care.xp = Math.min(200, care.xp + 5);
    commit(next, false);
  },
  redeemFood(quantity: number) {
    const next = structuredClone(data);
    const care = careFor(next);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5 || care.points < quantity * 10)
      throw Error("Check the quantity and your points balance.");
    care.points -= quantity * 10;
    care.food += quantity;
    commit(next, false);
  },
  addPetTime(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    const next = pointsSnapshot();
    const care = careFor(next);
    if (care.day !== localDay() || care.seconds >= onlineGoalSeconds || seconds < 1 || seconds > 12) return;
    care.seconds = Math.min(onlineGoalSeconds, care.seconds + Math.floor(seconds));
    if (care.seconds === onlineGoalSeconds) care.points += 5;
    commit(next, false);
  },
  sendPetMessage(projectId: string, peer: string, text: string, id: string) {
    const project = data.projects.find((item) => item.id === projectId && !item.archived);
    const members = projectMembers(project, data.members);
    if (!project || peer === "lin" || !members.some((m) => m.id === peer) || !members.some((m) => m.id === "lin"))
      throw Error("You can only message teammates in this project.");
    text = text.trim();
    if (!text || Array.from(text).length > 500) throw Error("Write a message between 1 and 500 characters.");
    const next = structuredClone(data);
    const thread = ((next.petThreads ??= {})[threadKey(projectId, peer)] ??= { messages: [], read: 0 });
    if (thread.messages.some((message) => message.id === id)) return;
    thread.messages.push({ id, from: "lin", text, at: new Date().toISOString() });
    commit(next, false);
  },
  readPetThread(projectId: string, peer: string, through: number) {
    const next = structuredClone(data);
    const thread = next.petThreads?.[threadKey(projectId, peer)];
    if (!thread || through <= thread.read || through > thread.messages.length) return;
    thread.read = through;
    commit(next, false);
  },
  exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "GridTogether-local-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
