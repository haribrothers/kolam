"use client";

import type { ComponentProps } from "react";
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

/** One AlertDialog with exactly the props the docs preview sets. */
export function AlertDialogPlayground(props: Partial<ComponentProps<typeof AlertDialog>>) {
  return (
    <AlertDialog destructive onConfirm={() => {}} {...props}>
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
  );
}
