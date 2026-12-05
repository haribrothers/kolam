"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../dropdown-menu";
import { ContextMenu } from ".";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Opens the context menu inside the panel, as a right-click a little into the area would. */
function OpenOnRightClick() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = area.current?.querySelector<HTMLElement>("[data-slot=context-menu-area]");
    if (!container || !element) return;
    const box = element.getBoundingClientRect();
    element.dispatchEvent(
      new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        // Whole pixels, as a real pointer reports, so the menu lands on the pixel grid.
        clientX: Math.round(box.left + box.width / 4),
        clientY: Math.round(box.top + 40),
      }),
    );
  }, [container]);
  return (
    <div ref={area} className="relative">
      <ContextMenu
        container={container}
        className="flex min-h-48 rounded-card border border-border border-dashed p-4"
        items={
          <>
            <DropdownMenuItem shortcut="Mod+[">Back</DropdownMenuItem>
            <DropdownMenuItem shortcut="Mod+R">Reload</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem defaultChecked>Show grid</DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>Inspect</DropdownMenuItem>
          </>
        }
      >
        <p className="text-muted-foreground text-sm">Right-click here</p>
      </ContextMenu>
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Context menu sheet: open at the pointer after a right-click. */
export function ContextMenuStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="open on right-click" wide>
        <OpenOnRightClick />
      </Panel>
    </div>
  );
}
