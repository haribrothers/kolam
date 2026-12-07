"use client";

import { useState } from "react";
import { Button } from "../button";
import { RadioGroup, RadioGroupItem } from ".";

export function RadioGroupInAFormDemo() {
  const [exported, setExported] = useState<string | null>(null);
  return (
    <form
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const format = String(new FormData(event.currentTarget).get("format"));
        setExported(`Exporting 128 orders as ${format.toUpperCase()}`);
      }}
    >
      <p id="radio-group-format-label" className="font-medium text-sm">
        Export format
      </p>
      {/* The name submits the selected value with the form, like native radio buttons. */}
      <RadioGroup
        aria-labelledby="radio-group-format-label"
        name="format"
        orientation="horizontal"
        defaultValue="csv"
      >
        <RadioGroupItem value="csv" label="CSV" />
        <RadioGroupItem value="json" label="JSON" />
        <RadioGroupItem value="pdf" label="PDF" />
      </RadioGroup>
      <Button type="submit" className="self-start">
        Export orders
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {exported}
      </p>
    </form>
  );
}
