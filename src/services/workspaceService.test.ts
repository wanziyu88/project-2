import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deliverable } from "@/types";
import { progressOf } from "@/utils/progress";
const map = new Map<string, string>();
const storage = {
  getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => map.set(key, value),
};
const deliverable: Deliverable = {
  id: "test",
  name: "成果",
  type: "text",
  content: "真实任务成果",
  createdAt: new Date().toISOString(),
};
beforeEach(() => {
  map.clear();
  vi.stubGlobal("localStorage", storage);
  vi.resetModules();
});
describe("本地成果与场景事务", () => {
  it("邀请成员须接受后才能分派任务及评价，刷新后保留状态", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const { projectMembers } = await import("@/utils/projectMembers");
    const project = {
      id: "invitation-test", name: "新项目", teamName: "新团队",
      description: "", deadline: "", colors: {}, sceneStage: 0,
      sceneTemplate: "dollhouse" as const,
    };
    expect(() => s.createProject(project, ["yu"])).toThrow();
    s.createProject(project, ["yu", "chen"]);
    const { projects, tasks, members } = s.getSnapshot();
    const created = projects.find(item => item.id === project.id)!;
    const invitation = created.membership!.invitations[0];
    const task = { ...tasks[0], id: "invited-task", projectId: project.id, assigneeId: "yu" };
    expect(projectMembers(created, members).map(member => member.id)).toEqual(["lin"]);
    expect(() => s.saveTask(task)).toThrow("Choose a member who has joined the project.");
    expect(() => s.saveMemberFeedback(project.id, "yu", "lin", 4)).toThrow();
    expect(s.acceptProjectInvitation(invitation.id)).toEqual({ projectId: project.id, memberId: "yu" });
    s.saveTask(task);
    s.saveMemberFeedback(project.id, "yu", "lin", 4);
    s.saveMemberFeedback(project.id, "yu", "lin", 5);
    const before = s.getSnapshot();
    s.acceptProjectInvitation(invitation.id);
    expect(s.getSnapshot()).toEqual(before);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    const after = reload.getSnapshot();
    expect(after.projects.find(item => item.id === project.id)?.membership).toEqual(
      before.projects.find(item => item.id === project.id)?.membership,
    );
    expect(after.projects.find(item => item.id === project.id)?.boxHouseConstruction?.owners).toEqual(
      before.projects.find(item => item.id === project.id)?.boxHouseConstruction?.owners,
    );
    expect(after.memberFeedback).toEqual([expect.objectContaining({ score: 5, reviewerId: "yu" })]);
  });
  it("迁移旧资料时保留任务并备份原文，补齐模板和精灵", async () => {
    const { createSeed } = await import("./seed");
    const old = createSeed();
    old.calendarRevision = 2;
    old.projects[0].name = "我的项目";
    old.members = old.members.filter((m) => m.id !== "he");
    old.tasks = old.tasks.filter((t) => t.assigneeId !== "he");
    old.tasks.find((t) => t.id === "task-5")!.title = "用户保存的任务名称";
    const raw = JSON.stringify(old);
    map.set("gridtogether-demo-v1", raw);
    const { workspaceService: s } = await import("./workspaceService");
    expect(
      s
        .getSnapshot()
        .tasks.filter((t) => old.tasks.some((saved) => saved.id === t.id)),
    ).toEqual(old.tasks);
    expect(s.getSnapshot().projects[0].sceneTemplate).toBe("treehouse");
    expect(s.getSnapshot().companions?.lin.completedTaskIds).toEqual([
      "task-5",
    ]);
    expect(map.get("gridtogether-before-immersive")).toBe(raw);
  });
  it("迁移备份失败也不能用示例覆盖原有项目", async () => {
    const { createSeed } = await import("./seed");
    const old = createSeed();
    old.calendarRevision = 2;
    old.projects[0].name = "用户已保存的项目";
    map.set("gridtogether-demo-v1", JSON.stringify(old));
    vi.stubGlobal("localStorage", {
      ...storage,
      setItem: () => {
        throw Error("quota");
      },
    });
    const { workspaceService: s } = await import("./workspaceService");
    expect(s.getSnapshot().projects[0].name).toBe("用户已保存的项目");
  });
  it.each(["dollhouse", "pond"] as const)(
    "%s 使用七个阶段并且切换项目不串进度",
    async (template) => {
      const { workspaceService: s } = await import("./workspaceService");
      const id = s.createSceneDemo(template);
      const tasks = s
        .getSnapshot()
        .tasks.filter((t) => t.projectId === id && t.status !== "done");
      tasks.forEach((t) => s.completeTask(t.id, { ...deliverable, id: t.id }));
      expect(
        s.getSnapshot().projects.find((p) => p.id === id)?.sceneStage,
      ).toBe(6);
      expect(s.getSnapshot().projects[0].sceneStage).toBe(3);
      expect(s.createSceneDemo(template)).toBe(id);
      expect(s.getSnapshot().projects.filter((p) => p.id === id)).toHaveLength(
        1,
      );
    },
  );
  it("精灵解锁按不同任务计数，重新打开任务不能重复奖励", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    expect(() =>
      s.saveCompanion("lin", {
        name: "薄荷",
        color: "#4fd2c5",
        accessory: "halo",
      }),
    ).toThrow();
    s.saveTask({...s.getSnapshot().tasks.find(t=>t.id==="task-0")!,assigneeId:"lin"});
    s.completeTask("task-0", deliverable);
    s.setStatus("task-0", "in_progress");
    s.completeTask("task-0", { ...deliverable, id: "again" });
    expect(s.getSnapshot().companions!.lin.completedTaskIds).toHaveLength(2);
    s.saveTask({...s.getSnapshot().tasks.find(t=>t.id==="task-1")!,assigneeId:"lin"});
    s.completeTask("task-1", deliverable);
    s.saveCompanion("lin", {
      name: "薄荷",
      color: "#f19fcf",
      accessory: "halo",
    });
    s.petCompanion();
    const before = s.getSnapshot();
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot()).toEqual(before);
    expect(reload.getSnapshot().companions!.lin.petted).toBe(true);
    expect(() =>
      reload.saveCompanion("yu", {
        name: "别人的",
        color: "#4fd2c5",
        accessory: "hat",
      }),
    ).toThrow();
  });
  it("完成必须有成果，空成果不可提交", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    expect(() => s.setStatus("task-0", "done")).toThrow();
    expect(() =>
      s.completeTask("task-0", { ...deliverable, content: " " }),
    ).toThrow();
    expect(s.getSnapshot().projects[0].sceneStage).toBe(3);
  });
  it("成果、任务、阶段、动态一起保存，刷新可恢复", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    s.saveTask({...s.getSnapshot().tasks.find(t=>t.id==="task-0")!,assigneeId:"lin"});
    s.completeTask("task-0", deliverable);
    const before = s.getSnapshot();
    expect(before.projects[0].sceneStage).toBe(progressOf(before.tasks.filter(t => t.projectId === "sprout")).stage);
    expect(before.tasks[0].status).toBe("done");
    expect(before.tasks[0].deliverables).toHaveLength(1);
    expect(before.activities.some(a=>a.text.includes("提交成果并完成"))).toBe(true);
    vi.resetModules();
    const { workspaceService: reloaded } = await import("./workspaceService");
    expect(reloaded.getSnapshot()).toEqual(before);
  });
  it("删除未完成任务不能直接跳建设阶段", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    ["task-0", "task-1", "task-2", "task-3"].forEach((id) => s.deleteTask(id));
    expect(s.getSnapshot().projects[0].sceneStage).toBe(3);
  });
  it("新增任务不会拆除已经建好的场景", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    s.saveTask({...s.getSnapshot().tasks.find(t=>t.id==="task-0")!,assigneeId:"lin"});
    s.completeTask("task-0", deliverable);
    const earned = s.getSnapshot().projects[0].sceneStage;
    s.saveTask({ ...s.getSnapshot().tasks[1], id: "new-task", weight: 3 });
    expect(s.getSnapshot().projects[0].sceneStage).toBe(earned);
  });
  it("拒绝重复完成，避免重复成果和奖励", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    s.saveTask({...s.getSnapshot().tasks.find(t=>t.id==="task-0")!,assigneeId:"lin"});
    s.completeTask("task-0", deliverable);
    expect(() => s.completeTask("task-0", deliverable)).toThrow();
    expect(s.getSnapshot().tasks[0].deliverables).toHaveLength(1);
  });
  it("存储失败不留下虚假的完成状态", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    vi.stubGlobal("localStorage", {
      ...storage,
      setItem: () => {
        throw Error("quota");
      },
    });
    expect(() => s.completeTask("task-0", deliverable)).toThrow();
    expect(s.getSnapshot().tasks[0].status).toBe("in_progress");
    expect(s.getSnapshot().projects[0].sceneStage).toBe(3);
  });
  it("没有当前项目个人成果时不能装饰", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    s.createProject({
      id: "new",
      name: "新项目",
      description: "",
      deadline: "2026-10-01",
      teamName: "团队",
      colors: {},
      sceneStage: 0,
    });
    expect(() => s.customize("new", "lin", "#719481")).toThrow();
  });
});
