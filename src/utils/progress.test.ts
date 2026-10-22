import { describe, it, expect, vi, afterEach } from "vitest";
import { progressOf, daysUntil } from "./progress";
import { createSeed } from "@/services/seed";
afterEach(() => vi.useRealTimers());
describe("真实成果驱动的加权进度", () => {
  it("空项目从零开始", () =>
    expect(progressOf([])).toEqual({
      percent: 0,
      stage: 0,
      completed: 0,
      total: 0,
    }));
  it("五人示例项目按权重计算完成比例", () =>
    expect(progressOf(createSeed().tasks)).toEqual({
      percent: 56,
      stage: 3,
      completed: 10,
      total: 18,
    }));
  it("没有成果的完成任务不计入进度", () => {
    const tasks = createSeed().tasks;
    tasks.forEach((t) => (t.deliverables = []));
    expect(progressOf(tasks).percent).toBe(0);
  });
  it("有成果但没有完成的任务不计入进度", () => {
    const tasks = createSeed().tasks;
    tasks.forEach((t) => (t.status = "in_progress"));
    expect(progressOf(tasks).stage).toBe(0);
  });
  it("只有全部完成并提交成果才到最终阶段", () => {
    const tasks = createSeed().tasks;
    tasks.forEach((t) => {
      t.status = "done";
      t.deliverables = [
        { id: "x", type: "text", content: "完成", name: "成果", createdAt: "" },
      ];
    });
    expect(progressOf(tasks).stage).toBe(7);
    expect(progressOf(tasks).percent).toBe(100);
  });
  it("截止日按日历天计算，不多算一天", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 8, 29, 15, 0));
    expect(daysUntil("2026-09-29")).toBe(0);
    expect(daysUntil("2026-10-13")).toBe(14);
    expect(daysUntil("2026-09-28")).toBe(-1);
  });
});
