"use client";

import { CopyIcon, SearchIcon, TrashIcon } from "../../demo/icons";
import { Button } from "../button";
import { Tooltip, type TooltipProps } from ".";

export function TooltipDemo(preview: Partial<TooltipProps>) {
  return (
    <div className="flex max-w-xl flex-wrap items-center gap-4 pt-10">
      <Tooltip content="Copy link" {...preview}>
        <Button size="icon" variant="outline" aria-label="Copy link">
          <CopyIcon />
        </Button>
      </Tooltip>
      <Tooltip content="Search" shortcut="⌘K">
        <Button size="icon" variant="outline" aria-label="Search">
          <SearchIcon />
        </Button>
      </Tooltip>
      <Tooltip content="Delete" side="bottom">
        <Button size="icon" variant="outline" aria-label="Delete">
          <TrashIcon />
        </Button>
      </Tooltip>
      <Tooltip content="Ask an owner to publish">
        <Button disabled>Publish</Button>
      </Tooltip>
    </div>
  );
}
