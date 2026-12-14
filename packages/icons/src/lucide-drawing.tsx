import type { LucideIcon } from "lucide-react";
import type { Drawing, DrawingProps } from "./types";

/** A Lucide icon as a drawing: lines at the given width. */
export function lucideDrawing(Component: LucideIcon): Drawing {
  return function LucideDrawing({ size, strokeWidth, iconStyle: _, ...props }: DrawingProps) {
    return <Component size={size} strokeWidth={strokeWidth} {...props} />;
  };
}
