"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from ".";

export function AlertDialogDiscardChangesDemo() {
  const [open, setOpen] = useState(true);
  const [discarded, setDiscarded] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-start gap-3">
      <AlertDialog
        destructive
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => setDiscarded(true)}
      >
        <AlertDialogTrigger>Close editor</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You changed the title and two paragraphs of Welcome guide. Closing now loses them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {/* The safe choice takes focus first and says what it does, not just "Cancel". */}
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction>Discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p role="status" className="text-muted-foreground text-sm">
        {discarded ? "Changes discarded" : null}
      </p>
    </div>
  );
}
