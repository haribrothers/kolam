"use client";

import { useState } from "react";
import { AlignCenterIcon, AlignLeftIcon, ListIcon } from "../../demo/icons";
import { Button } from "../button";
import { DropdownMenuItem } from "../dropdown-menu";
import { ButtonGroup, ButtonGroupMenu, type ButtonGroupProps } from ".";

export function ButtonGroupDemo(preview: Partial<ButtonGroupProps>) {
  const [published, setPublished] = useState<string | null>(null);
  // Base UI items take onClick and Radix items take onSelect; the demo runs under both.
  const run = (name: string) => ({
    onClick: () => setPublished(name),
    onSelect: () => setPublished(name),
  });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-6">
        <ButtonGroup attached aria-label="Message actions" {...preview}>
          <Button variant="outline">Archive</Button>
          <Button variant="outline">Snooze</Button>
          <Button variant="outline">Delete</Button>
        </ButtonGroup>
        <ButtonGroup attached aria-label="Publish">
          <Button onClick={() => setPublished("Published")}>Publish</Button>
          <ButtonGroupMenu label="More publish options">
            <DropdownMenuItem {...run("Scheduled")}>Schedule…</DropdownMenuItem>
            <DropdownMenuItem {...run("Saved as draft")}>Save as draft</DropdownMenuItem>
            <DropdownMenuItem {...run("Published to the team")}>
              Publish to team only
            </DropdownMenuItem>
          </ButtonGroupMenu>
        </ButtonGroup>
        <ButtonGroup attached aria-label="Text alignment">
          <Button variant="outline" size="icon" aria-label="Align left">
            <AlignLeftIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="Align centre">
            <AlignCenterIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="List">
            <ListIcon />
          </Button>
        </ButtonGroup>
        <ButtonGroup attached orientation="vertical" aria-label="Zoom">
          <Button variant="outline">Zoom in</Button>
          <Button variant="outline">Zoom out</Button>
        </ButtonGroup>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {published}
      </p>
    </div>
  );
}
