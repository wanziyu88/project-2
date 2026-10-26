import type { SceneTemplate } from "@/types";
export const sceneConfig = {
  treehouse: {
    name: "枫眠谷",
    english: "Maple Valley",
    description: "四份努力，在秋日林间建起温暖的小屋",
    part: "专属建设模块",
    partStage: 4,
    color: "#82c6b8",
    stages: [
      "发现一片空地",
      "准备建设木材",
      "搭起树屋框架",
      "铺设木板",
      "完成树屋外观",
      "布置温暖家具",
      "迎接森林伙伴",
      "枫眠谷已建成",
    ],
  },
  dollhouse: {
    name: "方寸之间",
    english: "Little Box House",
    description: "三份努力，在方寸之间安放日常",
    part: "专属建设模块",
    partStage: 3,
    color: "#efa3cb",
    stages: [
      "定位箱屋轮廓",
      "准备建设箱体",
      "搭建箱壳与家具",
      "小屋逐渐成形",
      "布置生活细节",
      "完善方寸日常",
      "方寸之间已建成",
    ],
  },
  pond: {
    name: "椰风屿",
    english: "Coconut Isle",
    description: "五份努力，共建一座椰风轻拂的小岛",
    part: "专属建设模块",
    partStage: 1,
    color: "#91cfc7",
    stages: [
      "发现一片海岸",
      "开始建设椰风屿",
      "小岛逐渐成形",
      "共同完善小岛",
      "海岛生机渐盛",
      "准备完成建设",
      "椰风屿已建成",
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
