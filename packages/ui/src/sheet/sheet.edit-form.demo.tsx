"use client";

import { useState } from "react";
import { Button } from "../button";
import { Field } from "../field";
import { Input } from "../input";
import { Label } from "../label";
import { Textarea } from "../textarea";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from ".";

export function SheetEditFormDemo() {
  const [open, setOpen] = useState(true);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>Edit customer</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Edit customer</SheetTitle>
          <SheetDescription>Changes apply to future orders.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <form
            id="sheet-edit-form"
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              setOpen(false);
            }}
          >
            <Field label="Name" required>
              <Input name="name" required defaultValue="Saffron Cafe" />
            </Field>
            <Field label="Contact email">
              <Input name="email" type="email" defaultValue="orders@saffron.example" />
            </Field>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sheet-edit-notes">Delivery notes</Label>
              <Textarea
                id="sheet-edit-notes"
                name="notes"
                aria-describedby="sheet-edit-notes-hint"
                defaultValue="Use the side entrance before 10 am."
              />
              <p id="sheet-edit-notes-hint" className="text-muted-foreground text-xs">
                Printed on every packing slip.
              </p>
            </div>
          </form>
        </SheetBody>
        {/* The footer stays in view while the body scrolls; `form` ties its button to the form. */}
        <SheetFooter>
          <SheetClose>Cancel</SheetClose>
          <Button type="submit" form="sheet-edit-form">
            Save changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
