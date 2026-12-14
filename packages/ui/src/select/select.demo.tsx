"use client";

import { useState } from "react";
import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Button } from "../button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import { Field } from "../field";
import { Select, SelectGroup, SelectItem, type SelectProps, SelectSeparator } from ".";

/** The Field options the docs preview tunes on this example, beside the control's own props. */
export const controls = [
  {
    prop: "labelPlacement",
    label: "Label",
    control: "select",
    default: "above",
    options: [
      { value: "above", label: "Above" },
      { value: "floating", label: "Floating" },
      { value: "side", label: "Side" },
    ],
  },
  { prop: "required", label: "Required", control: "toggle", default: false },
  {
    prop: "description",
    label: "Description",
    control: "toggle",
    default: true,
    written: 'description="…"',
  },
  { prop: "error", label: "Error", control: "toggle", default: false, written: 'error="…"' },
] as const;

/** The example's root element, as the preview's caption writes it. */
export const caption = '<Field label="Plan">';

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

export function SelectDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<SelectProps>) {
  const [saved, setSaved] = useState<string | null>(null);
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-8">
      <Field
        label="Plan"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "You can change it at any time." : undefined}
        error={error ? "Pick a plan" : undefined}
      >
        <Select placeholder="Choose a plan" {...preview}>
          {planItems}
        </Select>
      </Field>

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
