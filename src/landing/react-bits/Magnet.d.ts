import type { ReactNode } from "react";

export default function Magnet(props: {
  children: ReactNode;
  padding?: number;
  magnetStrength?: number;
  maxOffset?: number;
}): React.JSX.Element;
