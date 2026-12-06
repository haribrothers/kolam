"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@internal/ui/components/alert-dialog";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { useState } from "react";

/**
 * The "Delete project?" alert dialog, open on the given primitive and drawn inside its own small
 * page, so a modal primitive never takes over the homepage around it.
 */
export function DialogSample({ primitives }: { primitives: Primitives }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <main
      data-primitives={primitives}
      data-ready={container ? "" : undefined}
      className="h-dvh overflow-hidden bg-inset-ground"
    >
      <h1 className="sr-only">Delete project? dialog on {primitives}</h1>
      <div
        ref={setContainer}
        // A picture of the dialog: nothing in it takes focus, so the page around never scrolls.
        inert
        className="relative h-full [&_[data-slot=alert-dialog-backdrop]]:hidden"
      >
        {container ? (
          <PrimitivesProvider value={primitives}>
            <AlertDialog
              open
              destructive
              onOpenChange={() => {}}
              onConfirm={() => {}}
              container={container}
            >
              <AlertDialogContent className="max-h-none max-w-72">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete project?</AlertDialogTitle>
                  <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row justify-end">
                  {/* Drawn with the focus ring an opening dialog gives its safest button. */}
                  <AlertDialogCancel className="shadow-focus-ring" />
                  <AlertDialogAction>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </PrimitivesProvider>
        ) : null}
      </div>
    </main>
  );
}
