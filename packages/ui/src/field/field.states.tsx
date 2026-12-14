"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Input } from "../input";
import { Field } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Shows a field as it looks after the person has left it: errors appear on blur. */
function AfterBlur({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const input = ref.current?.querySelector("input");
    input?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Field sheet: with description, invalid, disabled, side, floating, with counter. */
export function FieldStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="with description">
        <Field label="Display name" description="Shown on your profile and invoices.">
          <Input defaultValue="Maya Iyer" />
        </Field>
      </Panel>
      <Panel label="invalid">
        <AfterBlur>
          <Field label="Work email" required error="Enter a full email address">
            <Input defaultValue="maya@" />
          </Field>
        </AfterBlur>
      </Panel>
      <Panel label="disabled">
        <Field label="Team ID" description="Set by your admin.">
          <Input defaultValue="acme-7c1" disabled />
        </Field>
      </Panel>
      <Panel label="side">
        <Field label="Name" labelPlacement="side">
          <Input defaultValue="Maya Iyer" />
        </Field>
      </Panel>
      <Panel label="floating, empty">
        <Field label="Email" labelPlacement="floating">
          <Input type="email" />
        </Field>
      </Panel>
      <Panel label="floating, filled and invalid">
        <AfterBlur>
          <Field
            label="Work email"
            labelPlacement="floating"
            required
            error="Enter a full email address"
          >
            <Input defaultValue="maya@" />
          </Field>
        </AfterBlur>
      </Panel>
      <Panel label="with counter">
        <Field label="Username" description="Letters, numbers and dashes.">
          <Input defaultValue="maya-iyer" maxLength={20} />
        </Field>
      </Panel>
    </div>
  );
}
