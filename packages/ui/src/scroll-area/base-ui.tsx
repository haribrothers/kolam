"use client";

import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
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
    <BaseScrollArea.Root
      data-slot="scroll-area"
      data-orientation={orientation}
      className={styles.root({ className })}
    >
      <BaseScrollArea.Viewport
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
        <BaseScrollArea.Content>{children}</BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {orientation !== "horizontal" ? (
        <BaseScrollArea.Scrollbar
          orientation="vertical"
          data-slot="scroll-area-scrollbar"
          className={styles.scrollbar()}
        >
          <BaseScrollArea.Thumb className={styles.thumb()} />
        </BaseScrollArea.Scrollbar>
      ) : null}
      {orientation !== "vertical" ? (
        <BaseScrollArea.Scrollbar
          orientation="horizontal"
          data-slot="scroll-area-scrollbar"
          className={styles.scrollbar()}
        >
          <BaseScrollArea.Thumb className={styles.thumb()} />
        </BaseScrollArea.Scrollbar>
      ) : null}
      {orientation === "both" ? <BaseScrollArea.Corner className={styles.corner()} /> : null}
    </BaseScrollArea.Root>
  );
}
