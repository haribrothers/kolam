"use client";

import { type ReactNode, useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Renders the open dialog inside the panel, over a scrim the size of the panel. */
function Stage({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div ref={setContainer} className="relative h-72 overflow-hidden rounded-overlay">
      {container ? children(container) : null}
    </div>
  );
}

/** Every state on the Dialog sheet: open with a form, and a scrolling body. */
export function DialogStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="open">
        <Stage>
          {(container) => (
            <Dialog open size="sm" adaptive="dialog" container={container}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Rename project</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="dialog-states-name">Name</Label>
                  <Input
                    id="dialog-states-name"
                    defaultValue="Acme dashboard"
                    data-state-focus=""
                  />
                </div>
                <DialogFooter>
                  <DialogClose>Cancel</DialogClose>
                  <Button>Save</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </Stage>
      </Panel>
      <Panel label="scrolling body">
        <Stage>
          {(container) => (
            <Dialog open size="sm" adaptive="dialog" container={container}>
              <DialogContent closeButton={false}>
                <DialogHeader>
                  <DialogTitle>Licence terms</DialogTitle>
                  <DialogDescription>Read to the end to agree.</DialogDescription>
                </DialogHeader>
                <DialogBody>
                  {Array.from({ length: 6 }, (_, i) => (
                    <p key={`term-${i + 1}`} className="mb-3 text-muted-foreground">
                      {i + 1}. You may copy, change and share the components in your own projects,
                      as long as this notice stays with the source.
                    </p>
                  ))}
                </DialogBody>
                <DialogFooter>
                  <DialogClose variant="default">I agree</DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </Stage>
      </Panel>
    </div>
  );
}
