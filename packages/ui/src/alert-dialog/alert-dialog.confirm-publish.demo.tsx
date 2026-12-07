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

export function AlertDialogConfirmPublishDemo() {
  const [open, setOpen] = useState(true);
  const [published, setPublished] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-start gap-3">
      {/* Without `destructive` the action is the primary colour: a big step, but not a loss. */}
      <AlertDialog open={open} onOpenChange={setOpen} onConfirm={() => setPublished(true)}>
        <AlertDialogTrigger variant="default">Publish</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish 3 changes?</AlertDialogTitle>
            <AlertDialogDescription>
              The new header, the updated contact page and the spring banner go live for every
              visitor.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction>Publish now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p role="status" className="text-muted-foreground text-sm">
        {published ? "3 changes are live" : null}
      </p>
    </div>
  );
}
