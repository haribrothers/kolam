"use client";

import { Button } from "../button";
import { Tooltip } from ".";

export function TooltipDisabledButtonDemo() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="font-medium">Spring campaign</h2>
        <p className="text-muted-foreground text-sm">Draft, last edited by Meera Iyer</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline">Preview</Button>
        {/* A disabled button can't be hovered or focused, so the tooltip wraps it and says why. */}
        <Tooltip content="Only workspace owners can publish" side="bottom">
          <Button disabled>Publish</Button>
        </Tooltip>
      </div>
    </div>
  );
}
