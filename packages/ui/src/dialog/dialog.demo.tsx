"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from ".";

const sizes: { size: NonNullable<DialogProps["size"]>; label: string }[] = [
  { size: "sm", label: "Small dialog" },
  { size: "md", label: "Medium dialog" },
  { size: "lg", label: "Large dialog" },
  { size: "full", label: "Full-screen dialog" },
];

export function DialogDemo(preview: Partial<DialogProps>) {
  const [name, setName] = useState("Acme dashboard");
  const [draft, setDraft] = useState(name);
  const [renaming, setRenaming] = useState(false);
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          Project: <span data-testid="project-name">{name}</span>
        </p>
        <Dialog
          open={renaming}
          onOpenChange={(open) => {
            if (open) setDraft(name);
            setRenaming(open);
          }}
          {...preview}
        >
          <DialogTrigger>Rename project</DialogTrigger>
          <DialogContent>
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                setName(draft);
                setRenaming(false);
              }}
            >
              <DialogHeader>
                <DialogTitle>Rename project</DialogTitle>
                <DialogDescription>Changes show on your public page.</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-2">
                <Label htmlFor="dialog-demo-name">Name</Label>
                <Input
                  id="dialog-demo-name"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
              </div>
              <DialogFooter>
                <DialogClose>Cancel</DialogClose>
                <Button type="submit">Save</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog>
        <DialogTrigger>Read the licence</DialogTrigger>
        <DialogContent closeButton={false}>
          <DialogHeader>
            <DialogTitle>Licence terms</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {Array.from({ length: 12 }, (_, i) => (
              <p key={`term-${i + 1}`} className="mb-3 text-muted-foreground">
                {i + 1}. You may copy, change and share the components in your own projects, for any
                purpose, as long as this notice stays with the source.
              </p>
            ))}
          </DialogBody>
          <DialogFooter>
            <DialogClose variant="default">I agree</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex flex-wrap gap-2">
        {sizes.map(({ size, label }) => (
          <Dialog key={size} size={size}>
            <DialogTrigger variant="ghost">{label}</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{label}</DialogTitle>
                <DialogDescription>Sized {size}.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose>Close</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </div>

      <Dialog>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
