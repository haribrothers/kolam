"use client";

import { type ReactNode, useState } from "react";
import { LinkIcon, StarIcon } from "../../demo/icons";
import { Popover, PopoverContent, PopoverTrigger } from ".";
import { ShareContent } from "./popover.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Renders the open popover inside the panel, so it shows in captures. */
function Stage({
  align,
  children,
}: {
  align: "start" | "end";
  children: (container: HTMLElement) => ReactNode;
}) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div
      className={
        align === "start"
          ? "relative flex h-48 items-start justify-center pt-6"
          : "relative flex h-48 items-end justify-center pb-10"
      }
    >
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Popover sheet: open below its focused trigger with an arrow, and above. */
export function PopoverStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="below trigger">
        <Stage align="start">
          {(container) => (
            <Popover open arrow container={container}>
              <PopoverTrigger data-state-focus="">
                <LinkIcon />
                Share
              </PopoverTrigger>
              <PopoverContent aria-label="Share">
                <ShareContent />
              </PopoverContent>
            </Popover>
          )}
        </Stage>
      </Panel>
      <Panel label="above trigger">
        <Stage align="end">
          {(container) => (
            <Popover open side="top" arrow container={container}>
              <PopoverTrigger size="icon" aria-label="Pin">
                <StarIcon />
              </PopoverTrigger>
              <PopoverContent aria-label="Pinned">
                <p>Pinned to the sidebar</p>
              </PopoverContent>
            </Popover>
          )}
        </Stage>
      </Panel>
    </div>
  );
}
