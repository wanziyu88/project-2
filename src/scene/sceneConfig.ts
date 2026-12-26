import type { SceneTemplate } from "@/types";
import { CABIN_MODULES } from "./cabin/cabinState";
import { MODULES as BOX_MODULES } from "./boxhouse/boxHouseConfig";
import { MODULES as ISLAND_MODULES } from "./island/islandConfig";

export const sceneTeamSize: Record<SceneTemplate, number> = {
  treehouse: CABIN_MODULES.length,
  dollhouse: BOX_MODULES.length,
  pond: ISLAND_MODULES.length,
};
export const sceneConfig = {
  treehouse: {
    name: "Maple Hollow",
    english: "Maple Valley",
    description: "Woodland cabin · 4 members",
    part: "Assigned Modules",
    partStage: 4,
    color: "#82c6b8",
    stages: [
      "Site Planning",
      "Materials",
      "Treehouse Frame",
      "Decking",
      "Exterior",
      "Furnishings",
      "Woodland Details",
      "Maple Hollow Complete",
    ],
  },
  dollhouse: {
    name: "Pocket House",
    english: "Little Box House",
    description: "Miniature house · 3 members",
    part: "Assigned Modules",
    partStage: 3,
    color: "#efa3cb",
    stages: [
      "Layout",
      "Case Materials",
      "Case & Furniture",
      "Main Structure",
      "Interior",
      "Finishing Details",
      "Pocket House Complete",
    ],
  },
  pond: {
    name: "Palm Isle",
    english: "Coconut Isle",
    description: "Coastal island · 5 members",
    part: "Assigned Modules",
    partStage: 1,
    color: "#91cfc7",
    stages: [
      "Coastline Plan",
      "Foundations",
      "Island Structure",
      "Module Assembly",
      "Habitat",
      "Finishing Touches",
      "Palm Isle Complete",
    ],
  },
} satisfies Record<
  SceneTemplate,
  {
    name: string;
    english: string;
    description: string;
    part: string;
    partStage: number;
    color: string;
    stages: string[];
  }
>;
export const sceneTemplates = Object.keys(sceneConfig) as SceneTemplate[];
