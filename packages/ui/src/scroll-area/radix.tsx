"use client";

import { ScrollArea as RadixScrollArea } from "radix-ui";
import { useRef } from "react";
import { fadeAttributes, type ScrollAreaProps, scrollAreaStyles, useScrollEdges } from "./styles";

const styles = scrollAreaStyles();

/** A scrolling box with thin, themed scrollbars that work the same on every system. */
export function ScrollArea({
  orientation = "vertical",
  fade = true,
  className,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...data
}: ScrollAreaProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(viewportRef);
  const scrollable = edges.overflowX || edges.overflowY;
  return (
    <RadixScrollArea.Root
      type="auto"
      data-slot="scroll-area"
      data-orientation={orientation}
      className={styles.root({ className })}
    >
      <RadixScrollArea.Viewport
        {...data}
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        tabIndex={scrollable ? 0 : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        role={scrollable && (ariaLabel || ariaLabelledBy) ? "region" : undefined}
        {...fadeAttributes(edges, fade)}
        className={styles.viewport()}
      >
        {children}
      </RadixScrollArea.Viewport>
      {orientation !== "horizontal" ? (
        <RadixScrollArea.Scrollbar
          orientation="vertical"
          data-slot="scroll-area-scrollbar"
          className={styles.scrollbar()}
        >
          <RadixScrollArea.Thumb className={styles.thumb()} />
        </RadixScrollArea.Scrollbar>
      ) : null}
      {orientation !== "vertical" ? (
        <RadixScrollArea.Scrollbar
          orientation="horizontal"
          data-slot="scroll-area-scrollbar"
          className={styles.scrollbar()}
        >
          <RadixScrollArea.Thumb className={styles.thumb()} />
        </RadixScrollArea.Scrollbar>
      ) : null}
      {orientation === "both" ? <RadixScrollArea.Corner className={styles.corner()} /> : null}
    </RadixScrollArea.Root>
  );
}
