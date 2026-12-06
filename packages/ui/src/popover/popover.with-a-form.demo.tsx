"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from ".";

export function PopoverWithAFormDemo() {
  const [open, setOpen] = useState(true);
  const [name, setName] = useState("Spring campaign");
  const [draft, setDraft] = useState(name);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="font-medium">{name}</h2>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setDraft(name);
        }}
      >
        <PopoverTrigger size="sm">Rename</PopoverTrigger>
        <PopoverContent aria-label="Rename project">
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) setName(draft.trim());
              setOpen(false);
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="popover-form-name">Project name</Label>
              <Input
                id="popover-form-name"
                size="sm"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <PopoverClose size="sm">Cancel</PopoverClose>
              <Button type="submit" size="sm">
                Save
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
