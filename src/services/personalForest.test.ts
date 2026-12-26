import { beforeEach, describe, it, expect, vi } from "vitest";
const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  });
});
describe("personal forest integration", () => {
  it("migrates actual completed tasks and preserves history on re-open transfer and reload", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const first = s.getSnapshot();
    const memories = first.forestMemories!.lin!;
    expect(memories.length).toBeGreaterThan(0);
    expect(
      memories.every(
        (r) =>
          r.source === "task" && first.tasks.some((t) => t.id === r.taskId),
      ),
    ).toBe(true);
    const snapshot = structuredClone(memories),
      task = first.tasks.find((t) => t.id === memories[0].taskId)!;
    s.setStatus(task.id, "in_progress");
    s.setStatus(task.id, "done");
    expect(s.getSnapshot().forestMemories!.lin).toEqual(snapshot);
    const changed = s
      .getSnapshot()
      .forestMemories!.lin.map((r) => ({ ...r, impact: 5 as const }));
    s.saveForestRecords(changed);
    expect(s.getSnapshot().forestMemories!.lin[0].plot).toEqual(
      snapshot[0].plot,
    );
    expect(
      JSON.parse(stored.get("gridtogether-demo-v1")!).forestMemories.lin[0]
        .impact,
    ).toBe(5);
    vi.resetModules();
    const { workspaceService: reload } = await import("./workspaceService");
    expect(reload.getSnapshot().forestMemories!.lin).toEqual(changed);
  });
  it("adds exactly one permanent plot when a personal task is completed", async () => {
    const { workspaceService: s } = await import("./workspaceService");
    const original = s.getSnapshot().tasks.find(t=>t.assigneeId==="lin")!;
    s.saveTask({...original,id:"forest-new-pending",status:"todo",deliverables:[]});
    const before = s.getSnapshot().forestMemories!.lin.length;
    const task = s
      .getSnapshot()
      .tasks.find((t) => t.assigneeId === "lin" && t.status !== "done")!;
    s.saveTask({
      ...task,
      status: "done",
      deliverables: [
        {
          id: "forest-test",
          name: "成果",
          type: "text",
          content: "完成",
          createdAt: "2026-10-30T05:00:00Z",
        },
      ],
    });
    const records = s.getSnapshot().forestMemories!.lin;
    expect(records.length).toBe(before + 1);
    expect(records.at(-1)!.taskId).toBe(task.id);
    expect(records.at(-1)!.dateSource).toBe("completed");
  });
});
