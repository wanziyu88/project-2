import type { ButtonHTMLAttributes, ReactNode } from "react";

type DockItem = {
  icon: ReactNode;
  label: string;
  className?: string;
  centered?: boolean;
  onClick: () => void;
  buttonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  buttonRef?: (button: HTMLButtonElement | null) => void;
};

export default function Dock(props: {
  items: DockItem[];
  label?: string;
  className?: string;
  baseItemSize?: number;
  magnification?: number;
  distance?: number;
  panelHeight?: number;
  gap?: number;
  theme?: "light" | "dark";
  tiles?: boolean;
  bounce?: boolean;
  showLabels?: boolean;
  showIndicators?: boolean;
}): ReactNode;
