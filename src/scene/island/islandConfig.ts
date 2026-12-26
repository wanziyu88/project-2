export const NODES = [0, 0.3, 0.6, 1] as const;
export type IslandNode = (typeof NODES)[number];
export type ModuleId = "water" | "beach" | "house" | "palms" | "details";
export type IslandProgress = Record<ModuleId, IslandNode>;
export const NODE_NAMES = ["Baseline", "Early Build", "Main Structure", "Complete"] as const;
export const MODULES: {
  id: ModuleId;
  name: string;
  english: string;
  stages: string[];
}[] = [
  {
    id: "water",
    name: "Water",
    english: "WATER",
    stages: ["Water boundary", "Water surface and ripples", "Three fish and a sea turtle", "All eight sea creatures"],
  },
  {
    id: "beach",
    name: "Beach",
    english: "BEACH",
    stages: ["Connected terrain", "Full sand bed", "Sand ridges and wet sand", "Sand grain and shells"],
  },
  {
    id: "house",
    name: "House",
    english: "HOUSE",
    stages: ["Building site", "Foundations and columns", "Walls and roof", "Doors, windows, and deck"],
  },
  {
    id: "palms",
    name: "Palms",
    english: "PALMS",
    stages: ["Planting sites", "Trunks", "Palm crowns", "Full grove and foliage"],
  },
  {
    id: "details",
    name: "Details",
    english: "DETAILS",
    stages: ["Scattered rocks", "Rock clusters and plants", "Clouds and small props", "Finishing touches"],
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
  sand: "#e5e4df",
  sandSide: "#deddd7",
  sandLight: "#faf9f5",
  mint: "#689a72",
  leaf: "#83aa63",
  pink: "#edbfd0",
  ivory: "#f7e9cf",
  wood: "#b38153",
  woodLight: "#d7ac76",
  rock: "#a4aa98",
};
