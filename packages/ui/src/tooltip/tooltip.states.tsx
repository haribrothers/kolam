"use client";

import { type ReactElement, type ReactNode, useState } from "react";
import { CopyIcon, SearchIcon, TrashIcon } from "../../demo/icons";
import { Button } from "../button";
import { Tooltip, type TooltipProps } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Shows the tooltip open inside the panel, so it shows in captures. */
function Shown({
  children,
  ...props
}: Omit<TooltipProps, "container" | "open" | "children"> & { children: ReactElement }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative flex h-24 items-center justify-center">
      {container ? (
        <Tooltip open container={container} {...props}>
          {children}
        </Tooltip>
      ) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Tooltip sheet: on top, with a shortcut, below, and on a disabled button. */
export function TooltipStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="top">
        <Shown content="Copy link">
          <Button size="icon" variant="outline" aria-label="Copy link" data-state-hover="">
            <CopyIcon />
          </Button>
        </Shown>
      </Panel>
      <Panel label="with shortcut">
        <Shown content="Search" shortcut="⌘K">
          <Button size="icon" variant="outline" aria-label="Search" data-state-focus="">
            <SearchIcon />
          </Button>
        </Shown>
      </Panel>
      <Panel label="bottom">
        <Shown content="Delete" side="bottom">
          <Button size="icon" variant="outline" aria-label="Delete">
            <TrashIcon />
          </Button>
        </Shown>
      </Panel>
      <Panel label="on a disabled button">
        <Shown content="Ask an owner to publish">
          <Button disabled>Publish</Button>
        </Shown>
      </Panel>
    </div>
  );
}
