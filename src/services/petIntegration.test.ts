import { beforeEach, expect, it, vi } from "vitest";
import { threadKey } from "@/utils/companionConfig";
const storage = new Map<string, string>();
const write = vi.fn((key: string, value: string) => {
  storage.set(key, value);
});
beforeEach(() => {
  storage.clear();
  write.mockClear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: write,
  });
  vi.resetModules();
});

it("keeps timed points and feeding consistent across reloads and failed writes", async () => {
  const { workspaceService: service } = await import("./workspaceService");
  const initial = service.getSnapshot();
  for (let i = 0; i < 59; i++) service.addPetTime(10);
  service.addPetTime(9);
  expect(service.getSnapshot().petCare?.points).toBe(10);
  service.addPetTime(1);
  expect(service.getSnapshot().petCare?.points).toBe(15);
  service.petCompanion();
  service.petCompanion();
  service.redeemFood(1);
  write.mockImplementationOnce(() => {
    throw Error("quota");
  });
  expect(() => service.feedCompanion()).toThrow();
  expect(service.getSnapshot().petCare).toMatchObject({
    points: 5,
    food: 2,
    xp: 5,
    pets: 1,
    feeds: 0,
  });
  service.feedCompanion();
  service.feedCompanion();
  expect(() => service.feedCompanion()).toThrow();
  expect(service.getSnapshot().tasks).toEqual(initial.tasks);
  expect(service.getSnapshot().projects).toEqual(initial.projects);
  vi.resetModules();
  const { workspaceService: restored } = await import("./workspaceService");
  expect(restored.getSnapshot().petCare).toMatchObject({
    points: 5,
    food: 0,
    xp: 15,
    feeds: 2,
  });
});

it("isolates team conversations, persists read state, and deduplicates retries", async () => {
  const { workspaceService: service } = await import("./workspaceService");
  const project = service.getSnapshot().projects[0];
  const key = threadKey(project.id, "yu");
  expect(service.getSnapshot().petThreads?.[key]?.read).toBe(1);
  service.readPetThread(project.id, "yu", 2);
  expect(() =>
    service.sendPetMessage("missing", "yu", "你好", "out"),
  ).toThrow();
  service.sendPetMessage(project.id, "yu", "你好", "retry");
  service.sendPetMessage(project.id, "yu", "你好", "retry");
  vi.resetModules();
  const { workspaceService: restored } = await import("./workspaceService");
  const thread = restored.getSnapshot().petThreads?.[key];
  expect(thread?.read).toBe(2);
  expect(
    thread?.messages.filter((message) => message.id === "retry"),
  ).toHaveLength(1);
});
