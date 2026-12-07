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

const terms = Array.from(
  { length: 12 },
  (_, i) =>
    `${i + 1}. You may copy, change and share the components in your own projects, for any purpose, as long as this notice stays with the source.`,
);

/** A long body scrolls between the header and footer, which stay in view. */
export function DialogScrollableContentDemo() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>Read the licence</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Licence terms</DialogTitle>
          <DialogDescription>Scroll to read them all.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {terms.map((term) => (
            <p key={term} className="mb-3 text-muted-foreground">
              {term}
            </p>
          ))}
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="default">I agree</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
