import { create } from "zustand";
export type PetAction = "pet" | "feed" | "wave" | "celebrate";
export const useCompanionUI = create<{
  action: PetAction | null;
  serial: number;
  memberId: string;
  play: (action: PetAction, memberId?: string) => void;
}>((set) => ({
  action: null,
  serial: 0,
  memberId: "lin",
  play: (action, memberId = "lin") => set((s) => ({ action, memberId, serial: s.serial + 1 })),
}));
