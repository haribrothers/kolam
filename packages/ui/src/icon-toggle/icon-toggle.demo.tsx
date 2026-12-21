"use client";

import { useState } from "react";
import { IconToggle } from ".";

/** A post's actions: like it (with a count), follow the author and save it. */
export function IconToggleDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <div className="flex w-80 flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="m-0 font-medium text-foreground text-sm">Monsoon theme, by Lakshmi</p>
      <div className="flex items-center gap-1">
        <IconToggle pressed={liked} onPressedChange={setLiked} data-testid="icon-toggle" />
        <span className="me-3 text-muted-foreground text-sm tabular-nums" aria-hidden="true">
          {liked ? 129 : 128}
        </span>
        <IconToggle preset="favourite" />
        <IconToggle preset="save" />
        <IconToggle preset="follow" className="ms-auto" />
      </div>
    </div>
  );
}
