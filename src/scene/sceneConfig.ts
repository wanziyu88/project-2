import type { SceneTemplate } from "@/types";
export const sceneConfig = {
  treehouse: {
    name: "林间树屋",
    english: "Treehouse",
    description: "在树影之间，搭起共同的小屋",
    part: "树屋屋顶",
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
      "我们的树屋完工啦",
    ],
  },
  dollhouse: {
    name: "玩偶之家",
    english: "Dollhouse",
    description: "一块积木，一间装满想法的家",
    part: "房屋外墙",
    partStage: 3,
    color: "#efa3cb",
    stages: [
      "空白的桌面",
      "整理彩色积木",
      "构建房屋组件",
      "搭建房屋框架",
      "完善房间内部",
      "迎接玩偶住客",
      "我们的玩偶之家完工啦",
    ],
  },
  pond: {
    name: "池塘生态",
    english: "Pond",
    description: "让一片沙滩，长成生机小世界",
    part: "池塘围石",
    partStage: 1,
    color: "#91cfc7",
    stages: [
      "发现一片沙滩",
      "挖洞引入清水",
      "开辟生态小池",
      "种下水草",
      "种植外围棕榈",
      "迎接水生伙伴",
      "我们的池塘完工啦",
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
