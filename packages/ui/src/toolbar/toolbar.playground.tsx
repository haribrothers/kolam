"use client";

import { BoldIcon, ItalicIcon, UnderlineIcon } from "../../demo/icons";
import { Toolbar, ToolbarButton, type ToolbarProps, ToolbarSeparator, ToolbarToggle } from ".";

/** One Toolbar with exactly the props the docs preview sets. */
export function ToolbarPlayground(props: Partial<ToolbarProps>) {
  return (
    <Toolbar aria-label="Text formatting" {...props}>
      <ToolbarToggle aria-label="Bold" defaultPressed>
        <BoldIcon />
      </ToolbarToggle>
      <ToolbarToggle aria-label="Italic">
        <ItalicIcon />
      </ToolbarToggle>
      <ToolbarToggle aria-label="Underline">
        <UnderlineIcon />
      </ToolbarToggle>
      <ToolbarSeparator />
      <ToolbarButton>Comment</ToolbarButton>
      <ToolbarButton>Share</ToolbarButton>
    </Toolbar>
  );
}
