import { create } from "zustand";
import type { View } from "@/types";
type UI = {
  view: View;
  projectId: string;
  scope: "team" | "mine";
  taskId: string | null;
  creatingTask: boolean;
  setView: (view: View) => void;
  setProject: (id: string) => void;
  setScope: (scope: "team" | "mine") => void;
  openTask: (id: string | null) => void;
  setCreatingTask: (open: boolean) => void;
};
export const useAppStore = create<UI>((set) => ({
  view: "overview",
  projectId: "sprout",
  scope: "team",
  taskId: null,
  creatingTask: false,
  setView: (view) => set({ view }),
  setProject: (projectId) => set({ projectId, view: "overview" }),
  setScope: (scope) => set({ scope }),
  openTask: (taskId) => set({ taskId }),
  setCreatingTask: (creatingTask) => set({ creatingTask }),
}));
