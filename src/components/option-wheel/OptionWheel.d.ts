import type { ComponentType } from "react";

declare const OptionWheel: ComponentType<{
  items: string[];
  itemDetails?: string[];
  defaultSelected?: number;
  textColor?: string;
  activeColor?: string;
  side?: "left" | "right";
  fontSize?: number;
  spacing?: number;
  curve?: number;
  tilt?: number;
  blur?: number;
  fade?: number;
  smoothing?: number;
  inset?: number;
  loop?: boolean;
  draggable?: boolean;
  soundUrl?: string;
  soundVolume?: number;
  onChange?: (index: number, item: string) => void;
  onActivate?: (index: number) => void;
}>;

export default OptionWheel;
