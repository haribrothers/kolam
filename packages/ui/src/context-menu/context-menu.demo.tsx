"use client";

import { useState } from "react";
import { Button } from "../button";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "../dropdown-menu";
import { ContextMenu } from ".";

const files = ["Logo.svg", "Hero.png", "Notes.md"];

export function ContextMenuDemo() {
  const [action, setAction] = useState<string | null>(null);
  const [grid, setGrid] = useState(true);
  // Base UI items take onClick and Radix items take onSelect; the demo runs under both.
  const run = (name: string) => ({
    onClick: () => setAction(name),
    onSelect: () => setAction(name),
  });

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {/* Every action in the menu is also on this toolbar, for people who can't right-click. */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setAction("Back")}>
          Back
        </Button>
        <Button variant="outline" size="sm" onClick={() => setAction("Reload")}>
          Reload
        </Button>
        <Button variant="outline" size="sm" aria-pressed={grid} onClick={() => setGrid((g) => !g)}>
          Show grid
        </Button>
      </div>
      <ContextMenu
        role="group"
        aria-label="Canvas"
        className="flex min-h-48 flex-col gap-3 rounded-card border border-border border-dashed p-4"
        items={
          <>
            <DropdownMenuItem shortcut="Mod+[" {...run("Back")}>
              Back
            </DropdownMenuItem>
            <DropdownMenuItem shortcut="Mod+R" {...run("Reload")}>
              Reload
            </DropdownMenuItem>
            <DropdownMenuSub label="Share">
              <DropdownMenuItem {...run("Copy link")}>Copy link</DropdownMenuItem>
              <DropdownMenuItem {...run("Email")}>Email</DropdownMenuItem>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
              Show grid
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>Inspect</DropdownMenuItem>
          </>
        }
      >
        <p className="text-muted-foreground text-sm">
          Right-click here, long-press, or press Shift + F10 on a file
        </p>
        <ul className="flex flex-wrap gap-2">
          {files.map((file) => (
            <li key={file}>
              <Button variant="secondary" size="sm" onClick={() => setAction(`Open ${file}`)}>
                {file}
              </Button>
            </li>
          ))}
        </ul>
      </ContextMenu>
      <p role="status" className="text-muted-foreground text-sm">
        {action ? `Last action: ${action}` : null}
      </p>
      <p className="text-muted-foreground text-sm">{grid ? "Grid shown" : "Grid hidden"}</p>
    </div>
  );
}
