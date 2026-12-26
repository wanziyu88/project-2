export const shapes = [
  ["round", "Default"],
  ["star", "Star"],
  ["pebble", "Pebble"],
  ["capsule", "Capsule"],
  ["cloud", "Cloud"],
  ["drop", "Droplet"],
] as const;
export type PetShape = (typeof shapes)[number][0];
export const palette = [
  ["Jelly Pink", "#ff7ad1"],
  ["Jelly Mint", "#02dfca"],
  ["Lemon", "#f3ff4e"],
  ["Coral", "#ff7e80"],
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
  yu: ["capsule", palette[3][1]],
  chen: ["round", palette[0][1]],
  an: ["pebble", palette[2][1]],
  he: ["cloud", palette[1][1]],
};
export const teamLooks: Record<string, { shape: PetShape; color: string }> = {
  yu: { shape: "capsule", color: palette[3][1] },
  chen: { shape: "star", color: palette[1][1] },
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
export type PetCare = ReturnType<typeof emptyCare> & {
  loginDay?: string;
  forestInteractionDay?: string;
};
export const feedingCost = 10;
export const onlineGoalSeconds = 600;
export type PetMessage = { id: string; from: string; text: string; at: string };
export type PetThread = { messages: PetMessage[]; read: number };
export const threadKey = (projectId: string, peer: string) =>
  JSON.stringify([projectId, "lin", peer]);
