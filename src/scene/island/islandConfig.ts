export const NODES = [0, 0.3, 0.6, 1] as const;
export type IslandNode = (typeof NODES)[number];
export type ModuleId = "water" | "beach" | "house" | "palms" | "details";
export type IslandProgress = Record<ModuleId, IslandNode>;
export const NODE_NAMES = ["基线", "初建", "主体", "完成"] as const;
export const MODULES: {
  id: ModuleId;
  name: string;
  english: string;
  stages: string[];
}[] = [
  {
    id: "water",
    name: "水域",
    english: "WATER",
    stages: ["水域边界", "果冻水面与划水", "三种鱼与海龟", "八个海洋生物"],
  },
  {
    id: "beach",
    name: "沙滩",
    english: "BEACH",
    stages: ["连续地形", "完整沙床", "沙脊与湿沙", "沙粒与贝壳"],
  },
  {
    id: "house",
    name: "房屋",
    english: "HOUSE",
    stages: ["建造位置", "地基和柱体", "墙体与屋顶", "门窗和露台"],
  },
  {
    id: "palms",
    name: "棕榈树",
    english: "PALMS",
    stages: ["种植点", "树干成形", "树冠展开", "多株与叶片"],
  },
  {
    id: "details",
    name: "细节",
    english: "DETAILS",
    stages: ["基础石块", "石组与植物", "气态云与小物", "整体点缀"],
  },
];
export function allModules(node: IslandNode): IslandProgress {
  return { water: node, beach: node, house: node, palms: node, details: node };
}
// The preview is deliberately ephemeral and never reads the main app's storage.
export const INITIAL_PROGRESS = allModules(0.6);
export const PALETTE = {
  water: "#80cfc6",
  waterEdge: "#60bcb4",
  sand: "#f1e6ca",
  sandSide: "#dfcda9",
  sandLight: "#f8f0db",
  mint: "#81b9a4",
  leaf: "#89c5ad",
  pink: "#edbfd0",
  ivory: "#fcf8ee",
  wood: "#c6a47b",
  woodLight: "#dfc6a1",
  rock: "#b7c6be",
};
