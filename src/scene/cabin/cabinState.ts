export const CABIN_MODULES = ["forest", "stairs", "house", "details"] as const;
export type CabinModule = (typeof CABIN_MODULES)[number];
export type CabinProgress = Record<CabinModule, number>;
export type CabinNode = 0 | 0.3 | 0.6 | 1;
export const CABIN_NODES: CabinNode[] = [0, 0.3, 0.6, 1];
export const FULL_CABIN: CabinProgress = {
  forest: 1,
  stairs: 1,
  house: 1,
  details: 1,
};
export const EMPTY_CABIN: CabinProgress = {
  forest: 0,
  stairs: 0,
  house: 0,
  details: 0,
};

export function cabinNode(value: number): CabinNode {
  if (!Number.isFinite(value)) return 0;
  return value >= 1 ? 1 : value >= 0.6 ? 0.6 : value >= 0.3 ? 0.3 : 0;
}

export function resolveCabin(progress: CabinProgress) {
  const nodes = Object.fromEntries(
    CABIN_MODULES.map((key) => [key, cabinNode(progress[key])]),
  ) as Record<CabinModule, CabinNode>;
  const house = nodes.forest >= 0.3 ? nodes.house : 0;
  const stairs = house >= 0.3 ? nodes.stairs : 0;
  const waits: Partial<Record<CabinModule, string>> = {};
  if (nodes.house > 0 && nodes.forest < 0.3)
    waits.house = "The platform unlocks once the forest reaches 30%.";
  if (nodes.stairs > 0 && house < 0.3)
    waits.stairs = "Reach 30% in Forest and Cabin to connect the stairs.";
  if (nodes.details > 0 && house < 0.6)
    waits.details = "Ground details are in place. Platform decor unlocks at 60% Cabin progress.";
  if (nodes.details >= 0.6 && nodes.forest < 0.6)
    waits.details = [waits.details, "Squirrels and birds appear at 60% Forest progress."]
      .filter(Boolean)
      .join(" · ");
  return {
    nodes,
    house,
    stairs,
    waits,
    platformDetails: house >= 0.6 ? nodes.details : 0,
    stairDecor: stairs >= 0.6 && nodes.details >= 0.6,
    warmWindows: house >= 0.6 && nodes.details === 1,
    canopyMotion: nodes.forest === 1,
    fallingLeaves: nodes.details === 1,
    wildlifeVisible: nodes.details >= 0.6 && nodes.forest >= 0.6,
    wildlifeMotion: nodes.details === 1 && nodes.forest >= 0.6,
  };
}

export const CABIN_COPY: Record<
  CabinModule,
  { name: string; subtitle: string; states: string[] }
> = {
  forest: {
    name: "Autumn Forest",
    subtitle: "The woodland that supports the treehouse",
    states: [
      "Terrain and planting sites",
      "Main trunk, support branches, and first trees",
      "Main canopy and surrounding trees",
      "Full canopy, ground cover, and interactive treetops",
    ],
  },
  stairs: {
    name: "Winding Staircase",
    subtitle: "A way from the forest floor to the cabin",
    states: [
      "Ground entrance marked",
      "Curved support and first four steps",
      "All steps and the landing connected",
      "Handrails, posts, and joints complete",
    ],
  },
  house: {
    name: "Raised Cabin",
    subtitle: "A cabin nestled among the branches",
    states: [
      "Platform marked",
      "Supports, platform, and frame",
      "Siding, openings, and pitched roof",
      "Doors, windows, railing, and roof trim complete",
    ],
  },
  details: {
    name: "Woodland Details",
    subtitle: "Plants, furnishings, and wildlife",
    states: [
      "Details pending",
      "Rocks, fallen leaves, and planters",
      "Plants, stool, windowsill decor, and wildlife",
      "Glowing windows, books, wind chimes, and animated wildlife",
    ],
  },
};

export const CABIN_PALETTE = {
  soil: "#AECBC0",
  ground: "#D6E1C6",
  moss: "#B5D1B2",
  bark: "#9B795F",
  barkLight: "#B18A6B",
  wood: "#E6CFAC",
  woodLight: "#F1DEBB",
  woodDark: "#BA936C",
  roof: "#6DA99B",
  roofLight: "#8DBBA8",
  roofDark: "#537F73",
  ink: "#395E58",
  mint: "#B5DED5",
  cream: "#FFF9EB",
  apricot: "#EFA579",
  gold: "#D9B77E",
  pink: "#F5C2DD",
  stone: "#C1CCC5",
  glass: "#BCDAD1",
  glow: "#FFD99B",
};
export type CabinPalette = typeof CABIN_PALETTE;
