import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deliverable } from "@/types";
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
    s.completeTask("task-0", deliverable);
    const before = s.getSnapshot();
    expect(before.projects[0].sceneStage).toBe(4);
    expect(before.tasks[0].status).toBe("done");
    expect(before.tasks[0].deliverables).toHaveLength(1);
    expect(before.activities[0].text).toContain("一起解锁");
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
    s.completeTask("task-0", deliverable);
    s.saveTask({ ...s.getSnapshot().tasks[1], id: "new-task", weight: 3 });
    expect(s.getSnapshot().projects[0].sceneStage).toBe(4);
  });
  it("拒绝重复完成，避免重复成果和奖励", async () => {
    const { workspaceService: s } = await import("./workspaceService");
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
