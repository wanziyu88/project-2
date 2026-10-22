import { describe, expect, it } from "vitest";
import { createSeed } from "@/services/seed";
import {
  createIslandConstruction,
  memberIslandProgress,
  nodeForWeights,
} from "./islandProgress";
import { islandResidentPosition } from "@/scene/island/residentPositions";
import { terrainHeight, WATER_LEVEL } from "@/scene/island/habitat";

describe("five independent island modules", () => {
  it.each([
    [0, 1000, 0],
    [296, 1000, 0],
    [300, 1000, 0.3],
    [596, 1000, 0.3],
    [600, 1000, 0.6],
    [996, 1000, 0.6],
    [1000, 1000, 1],
    [0, 0, 0],
  ])("maps %s / %s exactly", (done, total, node) => {
    expect(nodeForWeights(done, total)).toBe(node);
  });
  it("counts only the owner's weighted valid results in this project, without duplicates", () => {
    const seed = createSeed(),
      base = seed.tasks[0];
    const done = {
      ...base,
      id: "a",
      weight: 3 as const,
      status: "done" as const,
      deliverables: [
        {
          id: "d",
          type: "text" as const,
          content: "结果",
          name: "结果",
          createdAt: "",
        },
      ],
    };
    const tasks = [
      done,
      done,
      { ...base, id: "b", weight: 2 as const },
      { ...done, id: "other", projectId: "other" },
      { ...done, id: "team", assigneeId: "yu" },
      { ...done, id: "empty", weight: 1 as const, deliverables: [] },
    ];
    expect(memberIslandProgress(tasks, "sprout", "lin")).toEqual({
      total: 6,
      completed: 3,
      percent: 50,
      node: 0.3,
    });
  });
  it("keeps ownership and built nodes stable after sorting, and places five residents on dry land", () => {
    const data = createSeed(),
      project = { ...data.projects[0], sceneTemplate: "pond" as const };
    const construction = createIslandConstruction(
      project,
      data.tasks,
      data.members,
    );
    const saved = { ...project, islandConstruction: construction };
    expect(
      createIslandConstruction(saved, [], [...data.members].reverse()),
    ).toEqual(construction);
    expect(new Set(Object.values(construction.owners)).size).toBe(5);
    const positions = data.members.map((m, i) =>
      islandResidentPosition(saved, m.id, i),
    );
    for (const p of positions)
      expect(terrainHeight(p[0], p[2])).toBeGreaterThan(WATER_LEVEL + 0.025);
    for (let i = 0; i < positions.length; i++)
      for (let j = i + 1; j < positions.length; j++)
        expect(
          Math.hypot(
            positions[i][0] - positions[j][0],
            positions[i][2] - positions[j][2],
          ),
        ).toBeGreaterThan(0.42);
  });
});
