import type {
  BoxHouseProgress,
  ModuleId as BoxModuleId,
} from "@/scene/boxhouse/boxHouseConfig";
import type { IslandProgress, ModuleId } from "@/scene/island/islandConfig";
import type { CabinModule, CabinProgress } from "@/scene/cabin/cabinState";
export type CabinConstruction = {
  owners: Record<CabinModule, string>;
  built: CabinProgress;
};
export type Status = "todo" | "in_progress" | "done";
export type BoxHouseConstruction = {
  owners: Record<BoxModuleId, string>;
  built: BoxHouseProgress;
};
export type IslandConstruction = {
  owners: Record<ModuleId, string>;
  built: IslandProgress;
};
export type SceneTemplate = "treehouse" | "dollhouse" | "pond";
export type Accessory = "none" | "hat" | "ears" | "halo";
export type Companion = {
  forestAppearanceSet?: boolean;
  shape?: import("@/utils/companionConfig").PetShape;
  name: string;
  color: string;
  accessory: Accessory;
  petted: boolean;
  completedTaskIds: string[];
};
export type View = "overview" | "tasks" | "scene" | "deliverables" | "members";
export type Member = {
  id: string;
  name: string;
  role: string;
  color: string;
  initial: string;
};
export type Deliverable = {
  id: string;
  name: string;
  type: "file" | "text" | "link";
  content: string;
  createdAt: string;
};
export type Task = {
  scheduleStart?: string;
  scheduleEnd?: string;
  completedAt?: string;
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeId: string;
  status: Status;
  weight: 1 | 2 | 3;
  priority: "high" | "medium" | "low";
  deadline: string;
  deliverables: Deliverable[];
  comments: { id: string; text: string; author: string }[];
};
export type Project = {
  membership?: {
    creatorId: string;
    invitations: { id: string; memberId: string; acceptedAt?: string }[];
  };
  calendarColor?: string;
  archived?: boolean;
  cabinConstruction?: CabinConstruction;
  boxHouseConstruction?: BoxHouseConstruction;
  islandConstruction?: IslandConstruction;
  sceneTemplate?: SceneTemplate;
  id: string;
  name: string;
  description: string;
  deadline: string;
  teamName: string;
  sceneStage: number;
  colors: Record<string, string>;
};
export type Activity = {
  id: string;
  projectId: string;
  memberId: string;
  text: string;
  createdAt: string;
};
export type Workspace = {
  memberFeedback?: {
    projectId: string;
    reviewerId: string;
    memberId: string;
    score: number;
    updatedAt: string;
  }[];
  petRevision?: number;
  petCare?: import("@/utils/companionConfig").PetCare;
  petThreads?: Record<string, import("@/utils/companionConfig").PetThread>;
  calendarRevision?: number;
  sceneProgressRevision?: number;
  forestMemories?: Record<
    string,
    import("@/scene/forest/forestState").ForestMemory[]
  >;
  rewardedTaskIds?: string[];
  personalScenes?: Record<string, { stage: number; completionSerial: number }>;
  companions?: Record<string, Companion>;
  schemaRevision?: number;
  version: 1;
  projects: Project[];
  tasks: Task[];
  members: Member[];
  activities: Activity[];
};
