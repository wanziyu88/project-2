export const shapes = [
  ["jelly", "果冻"],
  ["round", "圆形"],
  ["pebble", "卵石"],
  ["square", "圆角方形"],
  ["capsule", "胶囊"],
  ["triangle", "三角形"],
  ["hexagon", "六边形"],
  ["cloud", "云朵"],
  ["drop", "水滴"],
] as const;
export type PetShape = (typeof shapes)[number][0];
export const palette = [
  ["墨青", "#344c48"],
  ["栗棕", "#a9866b"],
  ["柔珊瑚", "#e9998d"],
  ["杏橙", "#e6b187"],
  ["奶油黄", "#e6cf98"],
  ["鼠尾草", "#a8c7a0"],
  ["薄荷青", "#80c9bc"],
  ["雾蓝", "#a1c3d6"],
  ["雾紫", "#b8acd8"],
  ["柔粉", "#e6b5ce"],
  ["石灰绿", "#b6c2bc"],
  ["暖白", "#f0efe4"],
] as const;
export const presets: Record<string, readonly [PetShape, string]> = {
  lin: ["round", palette[6][1]],
  yu: ["square", palette[9][1]],
  chen: ["hexagon", palette[8][1]],
  an: ["pebble", palette[4][1]],
  he: ["cloud", palette[7][1]],
};
export const levels = [0, 20, 60, 120, 200];
export const localDay = () => new Date().toLocaleDateString("sv-SE");
export const emptyCare = () => ({
  points: 0,
  food: 0,
  xp: 0,
  day: "",
  seconds: 0,
  pets: 0,
  feeds: 0,
});
export type PetCare = ReturnType<typeof emptyCare>;
export type PetMessage = { id: string; from: string; text: string; at: string };
export type PetThread = { messages: PetMessage[]; read: number };
export const threadKey = (projectId: string, peer: string) =>
  JSON.stringify([projectId, "lin", peer]);
