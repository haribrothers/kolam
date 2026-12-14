"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../card";
import { Input } from "../input";
import { Field, type FieldProps } from ".";

/** The props the docs preview tunes on this example, one control each. */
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

export interface FieldDemoProps {
  labelPlacement?: FieldProps["labelPlacement"];
  required?: boolean;
  description?: boolean;
  error?: boolean;
}

export function FieldDemo({
  labelPlacement = "above",
  required = false,
  description = true,
  error = false,
}: FieldDemoProps) {
  const [email, setEmail] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // With an error, the field shows it as it would once the person has left it.
  useEffect(() => {
    if (!error) {
      setEmail((current) => (current === "sam@" ? "" : current));
      return;
    }
    setEmail((current) => current || "sam@");
    formRef.current
      ?.querySelector("input")
      ?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }, [error]);

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <CardDescription>We'll send a link to confirm it.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field
            label="Email"
            labelPlacement={labelPlacement}
            required={required}
            description={description ? "We never share it." : undefined}
            error={error ? "Enter an email address like name@example.com." : undefined}
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Button type="submit">Continue</Button>
        </form>
      </CardContent>
    </Card>
  );
}
