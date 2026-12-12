"use client";

import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { SearchIcon } from "../../demo/icons";
import { Field } from "../field";
import { Input, type InputProps } from ".";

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
export const caption = '<Field label="Email">';

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs">
      {children}
    </kbd>
  );
}

export function InputDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<InputProps>) {
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-4">
      <Field
        label="Email"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "We never share it." : undefined}
        error={error ? "Enter an email address like name@example.com." : undefined}
      >
        <Input type="email" placeholder="you@company.com" {...preview} />
      </Field>
      <Input
        aria-label="Search"
        type="search"
        placeholder="Search"
        clearable
        defaultValue="Button"
        start={<SearchIcon />}
        end={
          <span aria-hidden="true" className="flex gap-0.5 pe-1">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        }
      />
      <Input aria-label="Password" type="password" defaultValue="correct horse" />
      <Input aria-label="Work email" type="email" defaultValue="maya@" invalid />
      <Input aria-label="Team ID" defaultValue="acme-7c1" disabled />
      <Input aria-label="Small" size="sm" placeholder="Small" />
      <Input aria-label="Medium" size="md" placeholder="Medium" />
      <Input aria-label="Large" size="lg" placeholder="Large" />
    </div>
  );
}
