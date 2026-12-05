"use client";

import { type ReactNode, useState } from "react";
import { AlignCenterIcon, AlignLeftIcon, ListIcon } from "../../demo/icons";
import { Button } from "../button";
import { DropdownMenuItem } from "../dropdown-menu";
import { ButtonGroup, ButtonGroupMenu } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** The split button with its menu open, rendered inside the panel. */
function SplitOpen() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-36 w-full">
      {container ? (
        <ButtonGroup attached aria-label="Publish">
          <Button>Publish</Button>
          <ButtonGroupMenu
            label="More publish options"
            container={container}
            align="start"
            defaultOpen
          >
            <DropdownMenuItem>Schedule…</DropdownMenuItem>
            <DropdownMenuItem>Save as draft</DropdownMenuItem>
            <DropdownMenuItem>Publish to team only</DropdownMenuItem>
          </ButtonGroupMenu>
        </ButtonGroup>
      ) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Button group sheet: attached, split, focus on the middle button, vertical. */
export function ButtonGroupStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="attached">
        <ButtonGroup attached aria-label="Message actions">
          <Button variant="outline">Archive</Button>
          <Button variant="outline">Snooze</Button>
          <Button variant="outline">Delete</Button>
        </ButtonGroup>
      </Panel>
      <Panel label="split">
        <ButtonGroup attached aria-label="Publish">
          <Button>Publish</Button>
          <ButtonGroupMenu label="More publish options">
            <DropdownMenuItem>Schedule…</DropdownMenuItem>
            <DropdownMenuItem>Save as draft</DropdownMenuItem>
          </ButtonGroupMenu>
        </ButtonGroup>
      </Panel>
      <Panel label="split, menu open">
        <SplitOpen />
      </Panel>
      <Panel label="focus on middle">
        <ButtonGroup attached aria-label="Text alignment">
          <Button variant="outline" size="icon" aria-label="Align left">
            <AlignLeftIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="Align centre" data-state-focus="">
            <AlignCenterIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="List">
            <ListIcon />
          </Button>
        </ButtonGroup>
      </Panel>
      <Panel label="vertical">
        <ButtonGroup attached orientation="vertical" aria-label="Zoom">
          <Button variant="outline">Zoom in</Button>
          <Button variant="outline">Zoom out</Button>
        </ButtonGroup>
      </Panel>
    </div>
  );
}
