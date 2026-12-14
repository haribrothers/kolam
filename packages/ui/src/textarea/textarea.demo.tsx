"use client";

import { useState } from "react";
import { type FieldDemoOptions, useLeftField } from "../../demo/field";
import { Button } from "../button";
import { Field } from "../field";
import { Textarea, type TextareaProps } from ".";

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
export const caption = '<Field label="Message">';

export function TextareaDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
  ...preview
}: FieldDemoOptions & Partial<TextareaProps>) {
  const [sent, setSent] = useState(false);
  // With an error, the field shows it as it would once the person has left it.
  const ref = useLeftField<HTMLDivElement>(error);
  return (
    <div ref={ref} className="flex max-w-md flex-col gap-6">
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(true);
        }}
      >
        <Field
          label="Message"
          labelPlacement={labelPlacement}
          required={required}
          description={description ? "Press Cmd or Ctrl + Enter to send." : undefined}
          error={error ? "Write at least 20 characters" : undefined}
        >
          <Textarea {...preview} />
        </Field>
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm">
            Send
          </Button>
          {sent ? (
            <p role="status" className="text-muted-foreground text-sm">
              Sent
            </p>
          ) : null}
        </div>
      </form>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="textarea-about" className="font-medium text-sm">
          About your project
        </label>
        <Textarea
          id="textarea-about"
          placeholder="Tell us about your project…"
          autoGrow
          maxLength={280}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="textarea-summary" className="font-medium text-sm">
          Summary
        </label>
        <Textarea
          id="textarea-summary"
          invalid
          defaultValue="Hi"
          aria-describedby="textarea-summary-error"
        />
        <p id="textarea-summary-error" className="text-danger-text text-xs">
          Write at least 20 characters
        </p>
      </div>
    </div>
  );
}
