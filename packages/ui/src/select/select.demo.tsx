"use client";

import { useState } from "react";
import { Button } from "../button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import { Select, SelectGroup, SelectItem, type SelectProps, SelectSeparator } from ".";

// Items are read from the children, so keep them as elements rather than a component.
const planItems = (
  <>
    <SelectGroup label="Plans">
      <SelectItem value="free">Free</SelectItem>
      <SelectItem value="pro">Pro</SelectItem>
      <SelectItem value="team">Team</SelectItem>
    </SelectGroup>
    <SelectSeparator />
    <SelectItem value="enterprise" disabled>
      Enterprise
    </SelectItem>
  </>
);

export function SelectDemo(preview: Partial<SelectProps>) {
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-2">
        <label htmlFor="select-demo-plan" className="font-medium text-sm">
          Plan
        </label>
        <Select id="select-demo-plan" placeholder="Choose a plan" {...preview}>
          {planItems}
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="select-demo-current" className="font-medium text-sm">
          Current plan
        </label>
        <Select id="select-demo-current" defaultValue="pro">
          <SelectGroup label="Plans">
            <SelectItem value="free" description="For trying things out">
              Free
            </SelectItem>
            <SelectItem value="pro" description="For one person">
              Pro
            </SelectItem>
            <SelectItem value="team" description="Up to 10 people">
              Team
            </SelectItem>
          </SelectGroup>
        </Select>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(String(new FormData(event.currentTarget).get("plan")));
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="select-demo-required" className="font-medium text-sm">
            Plan for your team
          </label>
          <Select
            id="select-demo-required"
            placeholder="Choose a plan"
            name="plan"
            required
            errorMessage="Pick a plan"
          >
            {planItems}
          </Select>
        </div>
        <div>
          <Button type="submit">Continue</Button>
        </div>
        <p role="status" className="text-muted-foreground text-sm">
          {saved ? `Saved plan: ${saved}` : null}
        </p>
      </form>

      <div className="flex flex-col gap-3">
        <Select size="sm" aria-label="Small" defaultValue="team">
          {planItems}
        </Select>
        <Select size="md" aria-label="Medium" defaultValue="team">
          {planItems}
        </Select>
        <Select size="lg" aria-label="Large" defaultValue="team">
          {planItems}
        </Select>
        <Select aria-label="Disabled" defaultValue="team" disabled>
          {planItems}
        </Select>
      </div>

      {/* A select in a dialog opens its list above the dialog. */}
      <div>
        <Dialog adaptive="dialog">
          <DialogTrigger>Change plan</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change plan</DialogTitle>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-2">
              <label htmlFor="select-demo-dialog" className="font-medium text-sm">
                New plan
              </label>
              <Select id="select-demo-dialog" defaultValue="free">
                {planItems}
              </Select>
            </DialogBody>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
