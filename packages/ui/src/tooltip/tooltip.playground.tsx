"use client";

import { CopyIcon } from "../../demo/icons";
import { Button } from "../button";
import { Tooltip, type TooltipProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { content: "Copy link" };

/** One Tooltip with exactly the props the docs preview sets. */
export function TooltipPlayground(props: Partial<TooltipProps>) {
  return (
    <div className="pt-10">
      <Tooltip content="Copy link" {...props}>
        <Button size="icon" variant="outline" aria-label="Copy link">
          <CopyIcon />
        </Button>
      </Tooltip>
    </div>
  );
}
