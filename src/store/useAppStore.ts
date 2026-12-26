import { create } from "zustand";
import type { View } from "@/types";
type UI = {
  space: "personal" | "team";
  goPersonal: () => void;
  view: View;
  projectId: string;
  scope: "team" | "mine";
  taskId: string | null;
  taskMode: "details" | "deliverable";
  creatingTask: boolean;
  setView: (view: View) => void;
  setProject: (id: string) => void;
  setScope: (scope: "team" | "mine") => void;
  openTask: (id: string | null, mode?: UI["taskMode"]) => void;
  setCreatingTask: (open: boolean) => void;
};
export const useAppStore = create<UI>((set) => ({
  space: "personal",
  goPersonal: () => set({ space: "personal", scope: "mine", view: "overview" }),
  view: "overview",
  projectId: "sprout",
  scope: "mine",
  taskId: null,
  taskMode: "details",
  creatingTask: false,
  setView: (view) => set({ view }),
  setProject: (projectId) =>
    set({ projectId, space: "team", scope: "team", view: "overview" }),
  setScope: (scope) => set({ scope }),
  openTask: (taskId, taskMode = "details") => set({ taskId, taskMode }),
  setCreatingTask: (creatingTask) => set({ creatingTask }),
}));
