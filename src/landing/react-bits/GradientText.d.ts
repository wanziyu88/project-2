import type { ReactNode } from "react";

export default function GradientText(props: {
  children: ReactNode;
  colors?: string[];
  animationSpeed?: number;
  variant?: "linear" | "flow" | "conic";
  glow?: number;
}): React.JSX.Element;
