"use client";

import { type ReactNode, useState } from "react";
import { Field } from "../field";
import { PhoneInput } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Every state on the phone input sheet: default, focus, invalid, the open country list, fixed country, sizes and disabled. */
export function PhoneInputStates() {
  const [list, setList] = useState<HTMLDivElement | null>(null);
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="default">
        <PhoneInput aria-label="Mobile number" defaultCountry="IN" defaultValue="+919876543210" />
      </Panel>
      <Panel label="focus">
        <PhoneInput
          aria-label="Mobile number"
          defaultCountry="IN"
          defaultValue="+91987654"
          data-state-focus=""
        />
      </Panel>
      <Panel label="invalid">
        <PhoneInput
          aria-label="Mobile number"
          defaultCountry="IN"
          defaultValue="+9198765"
          error="Indian numbers have 10 digits"
        />
      </Panel>
      <Panel label="country list">
        <div ref={setList} className="relative min-h-88">
          {list ? (
            <PhoneInput
              aria-label="Mobile number"
              defaultCountry="IN"
              defaultOpen
              container={list}
            />
          ) : null}
        </div>
      </Panel>
      <Panel label="fixed country">
        <PhoneInput aria-label="Mobile number" countries={["IN"]} defaultValue="+919876543210" />
      </Panel>
      <Panel label="sizes">
        <PhoneInput aria-label="Small" size="sm" defaultCountry="IN" />
        <PhoneInput aria-label="Medium" size="md" defaultCountry="IN" />
        <PhoneInput aria-label="Large" size="lg" defaultCountry="IN" />
      </Panel>
      <Panel label="disabled">
        <PhoneInput
          aria-label="Mobile number"
          defaultCountry="IN"
          defaultValue="+919876543210"
          disabled
        />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Mobile number" labelPlacement="floating">
          <PhoneInput defaultCountry="IN" />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Mobile number" labelPlacement="floating">
          <PhoneInput defaultCountry="IN" defaultValue="+919876543210" />
        </Field>
      </Panel>
    </div>
  );
}
