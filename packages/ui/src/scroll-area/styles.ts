import { type ReactNode, type RefObject, useEffect, useState } from "react";
import { tv } from "tailwind-variants";

/**
 * A scrolling box with thin scrollbars: a 6 px rounded thumb 2 px from the edge that grows to 10 px
 * under the pointer, and never shorter than 24 px. The thumb reads the `scrollbar-thumb` token at
 * rest and `scrollbar-thumb-hover` under the pointer and while dragged; the track is transparent
 * at rest and takes `scrollbar-track` only under the pointer. Code panels and terminals set those
 * tokens to their own text colour, so a dark panel in light mode keeps a light thumb. The thumb
 * stays visible so people see there is more. An edge with more content past it fades out, and the
 * viewport takes keyboard
 * focus when it scrolls, so arrows and Page keys work.
 */
export const scrollAreaStyles = tv({
  slots: {
    root: "relative flex min-h-0 min-w-0 flex-col overflow-hidden",
    viewport: [
      "size-full min-h-0 flex-1 rounded-[inherit] outline-none",
      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
      "data-fade-top:mask-t-from-[calc(100%-var(--spacing)*6)] data-fade-bottom:mask-b-from-[calc(100%-var(--spacing)*6)]",
      "data-fade-left:mask-l-from-[calc(100%-var(--spacing)*6)] data-fade-right:mask-r-from-[calc(100%-var(--spacing)*6)]",
    ],
    scrollbar: [
      "group/scrollbar z-1 flex touch-none select-none rounded-full p-0.5",
      "transition-[padding] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "bg-transparent hover:bg-scrollbar-track hover:p-0 has-active:bg-scrollbar-track has-active:p-0",
      "data-[orientation=vertical]:w-2.5 data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col",
    ],
    thumb: [
      "relative flex-1 rounded-full bg-scrollbar-thumb",
      "transition-[background-color] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "group-hover/scrollbar:bg-scrollbar-thumb-hover active:bg-scrollbar-thumb-hover",
      "in-data-[orientation=vertical]:min-h-6 in-data-[orientation=horizontal]:min-w-6",
    ],
    corner: "bg-transparent",
  },
});

export interface ScrollAreaProps {
  /** Which scrollbars it shows. Default vertical. */
  orientation?: "vertical" | "horizontal" | "both";
  /** Fades an edge while there is more content past it. Default true. */
  fade?: boolean;
  /** Classes for the root; give it a fixed height or width. */
  className?: string;
  children?: ReactNode;
  /** Names the scrolling region for assistive tech. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Data attributes go to the viewport, the element that scrolls and takes focus. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface ScrollEdges {
  /** Whether content is wider or taller than the viewport. */
  overflowX: boolean;
  overflowY: boolean;
  /** Whether there is hidden content past each physical edge. */
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

const none: ScrollEdges = {
  overflowX: false,
  overflowY: false,
  top: false,
  bottom: false,
  left: false,
  right: false,
};

/** Reads which edges of a scrolling element have more content past them, as it scrolls and resizes. */
export function useScrollEdges(viewport: RefObject<HTMLElement | null>): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>(none);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const update = () => {
      const maxX = element.scrollWidth - element.clientWidth;
      const maxY = element.scrollHeight - element.clientHeight;
      // Right to left, scrollLeft runs from 0 at the start (right) down to -maxX.
      const rtl = getComputedStyle(element).direction === "rtl";
      const fromLeft = rtl ? maxX + element.scrollLeft : element.scrollLeft;
      const next: ScrollEdges = {
        overflowX: maxX > 1,
        overflowY: maxY > 1,
        top: element.scrollTop > 1,
        bottom: maxY - element.scrollTop > 1,
        left: maxX > 1 && fromLeft > 1,
        right: maxX > 1 && maxX - fromLeft > 1,
      };
      setEdges((previous) =>
        (Object.keys(next) as (keyof ScrollEdges)[]).every((key) => previous[key] === next[key])
          ? previous
          : next,
      );
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [viewport]);
  return edges;
}

/** The data attributes that fade the edges with more content past them. */
export function fadeAttributes(edges: ScrollEdges, fade: boolean) {
  if (!fade) return {};
  return {
    "data-fade-top": edges.top ? "" : undefined,
    "data-fade-bottom": edges.bottom ? "" : undefined,
    "data-fade-left": edges.left ? "" : undefined,
    "data-fade-right": edges.right ? "" : undefined,
  };
}
