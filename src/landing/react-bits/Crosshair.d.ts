import type { RefObject } from "react";

export default function Crosshair(props: {
  containerRef: RefObject<HTMLElement | null>;
  color?: string;
  targetEffect?: "lock" | "glitch" | "none";
  thickness?: number;
  opacity?: number;
  smoothing?: number;
  showCoordinates?: boolean;
}): React.JSX.Element;
