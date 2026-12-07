"use client";

import { useState } from "react";
import { Input } from "../input";
import { Field } from ".";

export function FieldCharacterCountDemo() {
  const [tagline, setTagline] = useState("Fresh filter coffee, roasted in Chennai");
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
      {/* A maxLength on the control adds the counter beside the description. */}
      <Field label="Page title" description="Shown in the browser tab and search results.">
        <Input maxLength={60} defaultValue="Saffron Cafe" />
      </Field>
      {/* The counter follows a controlled value too, and the input stops at the limit. */}
      <Field label="Tagline" description="Shown under the title on the home page.">
        <Input
          maxLength={40}
          value={tagline}
          onChange={(event) => setTagline(event.target.value)}
        />
      </Field>
    </div>
  );
}
