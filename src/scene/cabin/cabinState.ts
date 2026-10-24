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
    waits.house = "等待森林达到 0.3，主树干就位后搭建平台";
  if (nodes.stairs > 0 && house < 0.3)
    waits.stairs = "等待森林和房屋达到 0.3，连接支撑与平台";
  if (nodes.details > 0 && house < 0.6)
    waits.details = "地面细节已呈现；平台摆件等待房屋达到 0.6";
  if (nodes.details >= 0.6 && nodes.forest < 0.6)
    waits.details = [waits.details, "松鼠和鸟等待森林达到 0.6"]
      .filter(Boolean)
      .join("；");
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
    name: "秋日森林",
    subtitle: "承托树屋的第一片森林",
    states: [
      "地形与种植定位",
      "主树干、支撑分枝与首批树干",
      "主树冠与三分之二外围树林",
      "完整秋日树林、地被与弹性树梢",
    ],
  },
  stairs: {
    name: "弯曲木梯",
    subtitle: "从林间，一步步走向小屋",
    states: [
      "地面入口定位",
      "弯曲承重梁与前四级踏步",
      "全部踏步与转折平台贯通",
      "扶手、立柱与连接收口完成",
    ],
  },
  house: {
    name: "高架木屋",
    subtitle: "在枝桠间留下一处住所",
    states: [
      "平台位置标记",
      "支撑、平台与房屋骨架",
      "墙板、门窗开口与固定尖顶",
      "门窗、平台围栏与屋面收边完成",
    ],
  },
  details: {
    name: "林间日常",
    subtitle: "把生活慢慢搬进森林",
    states: [
      "静候生活痕迹",
      "石块、落叶与花盆底座",
      "花草、小凳、窗台摆件与静态松鼠和鸟",
      "暖窗、书本、风铃、落叶与森林动物循环",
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
