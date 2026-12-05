"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/**
 * Renders the open dialog inside the panel, over a scrim the size of the panel. `typed` fills the
 * confirm field as if the person had typed it.
 */
function Stage({
  typed,
  children,
}: {
  typed?: string;
  children: (container: HTMLElement) => ReactNode;
}) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!container || typed === undefined) return;
    const timer = setTimeout(() => {
      const input = container.querySelector<HTMLInputElement>("[data-slot=alert-dialog-confirm]");
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, typed);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    return () => clearTimeout(timer);
  }, [container, typed]);
  return (
    <div ref={setContainer} className="relative h-76 overflow-hidden rounded-overlay">
      {container ? children(container) : null}
    </div>
  );
}

/** Every state on the Alert dialog sheet: destructive, and type to confirm part-way through. */
export function AlertDialogStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="destructive">
        <Stage>
          {(container) => (
            <AlertDialog open destructive onConfirm={() => {}} container={container}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Acme dashboard?</AlertDialogTitle>
                  <AlertDialogDescription>
                    12 pages and their comments will be removed. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel />
                  <AlertDialogAction>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </Stage>
      </Panel>
      <Panel label="type to confirm">
        <Stage typed="acm">
          {(container) => (
            <AlertDialog
              open
              destructive
              confirmText="acme"
              onConfirm={() => {}}
              container={container}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete the Acme team?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Type <strong>acme</strong> to confirm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel />
                  <AlertDialogAction>Delete team</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </Stage>
      </Panel>
    </div>
  );
}
