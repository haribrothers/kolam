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

const removeMember = () => new Promise<void>((resolve) => setTimeout(resolve, 1500));

export function AlertDialogAsyncActionDemo() {
  const [open, setOpen] = useState(true);
  const [removed, setRemoved] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-start gap-3">
      {/* While the returned promise is pending the action shows a spinner; the dialog closes when it resolves. */}
      <AlertDialog
        destructive
        open={open}
        onOpenChange={setOpen}
        onConfirm={async () => {
          await removeMember();
          setRemoved(true);
        }}
      >
        <AlertDialogTrigger variant="destructive" disabled={removed}>
          Remove member
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Meera Iyer from Acme?</AlertDialogTitle>
            <AlertDialogDescription>
              She loses access to 8 projects straight away. Her pages and comments stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction>Remove member</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p role="status" className="text-muted-foreground text-sm">
        {removed ? "Meera Iyer was removed from Acme" : null}
      </p>
    </div>
  );
}
