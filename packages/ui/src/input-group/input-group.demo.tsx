"use client";

import { useId } from "react";
import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { SearchIcon } from "../../demo/icons";
import { Button } from "../button";
import { Field } from "../field";
import { InputGroup, type InputGroupProps } from ".";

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
export const caption = '<Field label="Website">';

const kbd = "rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs";

export function InputGroupDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<InputGroupProps>) {
  const id = useId();
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-sm flex-col gap-6">
      <Field
        label="Website"
        labelPlacement={labelPlacement}
        required={required}
        description={description ? "Where people find you." : undefined}
        error={error ? "Use letters, numbers and dashes only" : undefined}
      >
        <InputGroup start="https://" end=".dev" defaultValue="acme" {...preview} />
      </Field>
      <InputGroup
        aria-label="Search docs"
        type="search"
        placeholder="Search docs"
        start={<SearchIcon />}
        end={
          <span aria-hidden="true" className="flex gap-1">
            <kbd className={kbd}>⌘</kbd>
            <kbd className={kbd}>K</kbd>
          </span>
        }
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-invite`} className="font-medium text-sm">
          Invite a teammate
        </label>
        <InputGroup
          id={`${id}-invite`}
          type="email"
          placeholder="maya@acme.dev"
          end={<Button>Invite</Button>}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-price`} className="font-medium text-sm">
          Monthly price
        </label>
        <InputGroup
          id={`${id}-price`}
          inputMode="numeric"
          defaultValue="1,200"
          start="₹"
          end="per month"
          startInName
          endInName
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-bad`} className="font-medium text-sm">
          Custom domain
        </label>
        <InputGroup
          id={`${id}-bad`}
          start="https://"
          defaultValue="acme dev"
          invalid
          aria-describedby={`${id}-bad-error`}
        />
        <p id={`${id}-bad-error`} className="text-danger-text text-xs">
          Use letters, numbers and dashes only
        </p>
      </div>
      <InputGroup aria-label="Small" size="sm" start="@" placeholder="handle" />
      <InputGroup aria-label="Large" size="lg" start="@" placeholder="handle" />
    </div>
  );
}
