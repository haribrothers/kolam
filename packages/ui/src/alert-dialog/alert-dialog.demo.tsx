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

export function AlertDialogDemo() {
  const [status, setStatus] = useState("");
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-wrap gap-3">
        <AlertDialog destructive onConfirm={() => setStatus("Deleted Acme dashboard")}>
          <AlertDialogTrigger variant="destructive">Delete dashboard</AlertDialogTrigger>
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

        <AlertDialog
          destructive
          confirmText="acme"
          onConfirm={() => setStatus("Deleted the Acme team")}
        >
          <AlertDialogTrigger>Delete team</AlertDialogTrigger>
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
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {status}
      </p>
    </div>
  );
}
