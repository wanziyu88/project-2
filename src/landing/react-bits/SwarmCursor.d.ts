import type { ComponentType, RefObject } from "react";

declare const SwarmCursor: ComponentType<{
  scopeRef?: RefObject<HTMLElement | null>;
  className?: string;
  count?: number;
  size?: number;
  spread?: number;
  swirl?: number;
  clickEffect?: "burst" | "pulse" | "none";
  lightMode?: boolean;
  color?: string;
  accentColor?: string;
  idle?: "roam" | "gather" | "hide";
  intro?: boolean;
}>;

export default SwarmCursor;
