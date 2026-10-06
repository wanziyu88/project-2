import { create } from "zustand";
export type PetAction = "pet" | "feed" | "wave" | "celebrate";
export const useCompanionUI = create<{
  action: PetAction | null;
  serial: number;
  play: (action: PetAction) => void;
}>((set) => ({
  action: null,
  serial: 0,
  play: (action) => set((s) => ({ action, serial: s.serial + 1 })),
}));
