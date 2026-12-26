import type { ComponentType, CSSProperties, ReactNode } from "react";

declare const CursorGrid: ComponentType<{
  cellSize?: number;
  color?: string;
  gridColor?: string;
  highlight?: "area" | "cell";
  gridStyle?: "lines" | "dots" | "crosses";
  radius?: number;
  holdTime?: number;
  fadeDuration?: number;
  fillOpacity?: number;
  gridOpacity?: number;
  spotlight?: number;
  clickPulse?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}>;

export default CursorGrid;
