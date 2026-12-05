"use client";

import { type ReactNode, useState } from "react";
import { Menubar } from ".";
import { editorMenus } from "./menubar.demo";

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

const noAction = () => ({ onClick: () => {}, onSelect: () => {} });

/** Every state on the Menubar sheet: the Edit menu open. */
export function MenubarStates() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="menu open" wide>
        <div className="relative min-h-64">
          {container ? (
            <Menubar
              aria-label="Editor"
              defaultValue="Edit"
              container={container}
              menus={editorMenus(noAction)}
            />
          ) : null}
          <div ref={setContainer} />
        </div>
      </Panel>
    </div>
  );
}
