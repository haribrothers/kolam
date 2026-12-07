"use client";

import { useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from ".";

/** A dialog opened from another: Esc closes only the top one. */
export function DialogNestedDialogDemo() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>Edit page</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit page</DialogTitle>
          <DialogDescription>Pick a colour for the page header.</DialogDescription>
        </DialogHeader>
        <Dialog size="sm">
          <DialogTrigger>Pick a colour</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Pick a colour</DialogTitle>
              <DialogDescription>Esc closes only this dialog.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose>Back</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <DialogFooter>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
