"use client";

import { useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from ".";

const steps = ["Pick a theme", "Add your logo", "Invite your team"];

/** `adaptive="auto"` is the default: a centred dialog from 640 px, a bottom drawer below. */
export function DialogDrawerOnPhonesDemo() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog adaptive="auto" open={open} onOpenChange={setOpen}>
      <DialogTrigger>Get started</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Get started</DialogTitle>
          <DialogDescription>Three steps to your first page.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ol className="flex list-decimal flex-col gap-2 ps-5 text-sm">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="default">Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
