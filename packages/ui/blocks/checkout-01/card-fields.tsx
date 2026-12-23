"use client";

import { Field } from "../../src/field";
import { Input } from "../../src/input";

/**
 * Stand-ins for your payment provider's own fields, which `cardFieldsSlot` puts here instead.
 * They have no names, so a form never sends them, and nothing reads what is typed.
 */
export function SampleCardFields() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      <Field label="Card number" className="col-span-full">
        <Input inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234" />
      </Field>
      <Field label="Expiry date">
        <Input inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" />
      </Field>
      <Field label="Security code">
        <Input inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" />
      </Field>
      <p className="col-span-full text-muted-foreground text-xs">
        Sample fields. Don’t enter a real card.
      </p>
    </div>
  );
}
