export const shapes = [
  ["jelly", "果冻"],
  ["round", "圆形"],
  ["pebble", "卵石"],
  ["square", "圆角方形"],
  ["capsule", "胶囊"],
  ["hexagon", "六边形"],
  ["cloud", "云朵"],
  ["drop", "水滴"],
] as const;
export type PetShape = (typeof shapes)[number][0];
export const palette = [
  ["果冻粉", "#ff7ad1"],
  ["果冻青", "#02dfca"],
  ["柠檬黄", "#f3ff4e"],
  ["珊瑚红", "#ff7e80"],
] as const;
// Retain saved shapes and outfits while upgrading the previous preset colors.
const legacyColors: Record<string, string> = {
  "#ed62b5": palette[0][1], "#e6b5ce": palette[0][1], "#b8acd8": palette[0][1],
  "#344c48": palette[1][1], "#a8c7a0": palette[1][1], "#80c9bc": palette[1][1],
  "#a1c3d6": palette[1][1], "#b6c2bc": palette[1][1],
  "#e6cf98": palette[2][1], "#f0efe4": palette[2][1],
  "#a9866b": palette[3][1], "#e9998d": palette[3][1], "#e6b187": palette[3][1],
};
export const companionColor = (color: string) => legacyColors[color.toLowerCase()] ?? color;
export const presets: Record<string, readonly [PetShape, string]> = {
  lin: ["round", palette[0][1]],
  yu: ["square", palette[3][1]],
  chen: ["hexagon", palette[0][1]],
  an: ["pebble", palette[2][1]],
  he: ["cloud", palette[1][1]],
};
export const teamLooks: Record<string, { shape: PetShape; color: string }> = {
  yu: { shape: "capsule", color: palette[3][1] },
  chen: { shape: "jelly", color: palette[1][1] },
  an: { shape: "round", color: palette[2][1] },
  he: { shape: "pebble", color: palette[0][1] },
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
