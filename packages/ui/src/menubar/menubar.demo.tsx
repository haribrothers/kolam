"use client";

import { useState } from "react";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "../dropdown-menu";
import { Menubar, type MenubarMenu } from ".";

/** The editor's menus. `run` gives each item its action under either primitive. */
export function editorMenus(
  run: (name: string) => { onClick: () => void; onSelect: () => void },
  view?: {
    ruler: boolean;
    setRuler: (on: boolean) => void;
    zoom: string;
    setZoom: (zoom: string) => void;
  },
): MenubarMenu[] {
  return [
    {
      label: "File",
      items: (
        <>
          <DropdownMenuItem shortcut="Mod+N" {...run("New file")}>
            New file
          </DropdownMenuItem>
          <DropdownMenuItem shortcut="Mod+O" {...run("Open")}>
            Open…
          </DropdownMenuItem>
          <DropdownMenuSub label="Export as">
            <DropdownMenuItem {...run("Export PNG")}>PNG</DropdownMenuItem>
            <DropdownMenuItem {...run("Export SVG")}>SVG</DropdownMenuItem>
            <DropdownMenuItem {...run("Export PDF")}>PDF</DropdownMenuItem>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem shortcut="Mod+S" {...run("Save")}>
            Save
          </DropdownMenuItem>
        </>
      ),
    },
    {
      label: "Edit",
      items: (
        <>
          <DropdownMenuItem shortcut="Mod+Z" {...run("Undo")}>
            Undo
          </DropdownMenuItem>
          <DropdownMenuItem shortcut="Shift+Mod+Z" disabled>
            Redo
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem shortcut="Mod+X" {...run("Cut")}>
            Cut
          </DropdownMenuItem>
          <DropdownMenuItem shortcut="Mod+C" {...run("Copy")}>
            Copy
          </DropdownMenuItem>
          <DropdownMenuItem shortcut="Mod+V" {...run("Paste")}>
            Paste
          </DropdownMenuItem>
        </>
      ),
    },
    {
      label: "View",
      items: (
        <>
          <DropdownMenuCheckboxItem
            checked={view?.ruler}
            defaultChecked={view ? undefined : true}
            onCheckedChange={view?.setRuler}
            shortcut="Mod+R"
          >
            Show ruler
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            label="Zoom"
            value={view?.zoom}
            defaultValue={view ? undefined : "100"}
            onValueChange={view?.setZoom}
          >
            <DropdownMenuRadioItem value="50">50%</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="100">100%</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="200">200%</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </>
      ),
    },
    {
      label: "Help",
      items: (
        <>
          <DropdownMenuItem href="#docs">Documentation</DropdownMenuItem>
          <DropdownMenuItem shortcut="Mod+/" {...run("Keyboard shortcuts")}>
            Keyboard shortcuts
          </DropdownMenuItem>
        </>
      ),
    },
  ];
}

export function MenubarDemo() {
  const [action, setAction] = useState<string | null>(null);
  const [ruler, setRuler] = useState(true);
  const [zoom, setZoom] = useState("100");
  // Base UI items take onClick and Radix items take onSelect; the demo runs under both.
  const run = (name: string) => ({
    onClick: () => setAction(name),
    onSelect: () => setAction(name),
  });
  return (
    <div className="flex flex-col gap-4">
      <Menubar aria-label="Editor" menus={editorMenus(run, { ruler, setRuler, zoom, setZoom })} />
      <p role="status" className="text-muted-foreground text-sm">
        {action ? `Last action: ${action}` : null}
      </p>
      <p className="text-muted-foreground text-sm">
        {`Ruler ${ruler ? "shown" : "hidden"}, zoom ${zoom}%`}
      </p>
    </div>
  );
}
