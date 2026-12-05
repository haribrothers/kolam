"use client";

import { type ReactNode, useState } from "react";
import { Sheet, SheetBody, SheetContent, SheetHeader, type SheetProps, SheetTitle } from ".";
import { orderNumber } from "./sheet.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Placeholder lines for the sheet's content. */
function Lines() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <span className="h-2 w-4/5 rounded-full bg-muted" />
      <span className="h-2 w-3/5 rounded-full bg-muted" />
      <span className="h-2 w-full rounded-full bg-muted" />
    </div>
  );
}

/** Renders the open sheet inside a page-like frame, over a scrim the size of the frame. */
function OpenSheet({ side, title }: { side: NonNullable<SheetProps["side"]>; title: string }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div
      ref={setContainer}
      className="relative h-120 overflow-hidden rounded-overlay bg-background"
    >
      {container ? (
        <Sheet open side={side} container={container}>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
            </SheetHeader>
            <SheetBody>
              <Lines />
            </SheetBody>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
}

/** Every state on the Sheet sheet: open from the right, left, top and bottom. */
export function SheetStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="right">
        <OpenSheet side="right" title={`Order #${orderNumber}`} />
      </Panel>
      <Panel label="left">
        <OpenSheet side="left" title="Navigation" />
      </Panel>
      <Panel label="top">
        <OpenSheet side="top" title="Announcements" />
      </Panel>
      <Panel label="bottom">
        <OpenSheet side="bottom" title="Cart" />
      </Panel>
    </div>
  );
}
