"use client";

import { BoldIcon, ItalicIcon, LinkIcon, UnderlineIcon } from "../../demo/icons";
import { Button } from "../button";
import { Tooltip } from ".";

const tools = [
  { name: "Bold", shortcut: "Mod+B", icon: <BoldIcon /> },
  { name: "Italic", shortcut: "Mod+I", icon: <ItalicIcon /> },
  { name: "Underline", shortcut: "Mod+U", icon: <UnderlineIcon /> },
  { name: "Add link", shortcut: "Mod+K", icon: <LinkIcon /> },
];

export function TooltipToolbarShortcutsDemo() {
  return (
    <div className="flex justify-center pt-10">
      <div className="flex items-center gap-1 rounded-card border border-border bg-surface p-1">
        {tools.map(({ name, shortcut, icon }) => (
          // The tooltip shows the name; the aria-label is what names the button.
          <Tooltip key={name} content={name} shortcut={shortcut}>
            <Button size="icon" variant="ghost" aria-label={name}>
              {icon}
            </Button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
