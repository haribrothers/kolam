import type { ReactNode } from "react";
import { Field } from "../field";
import { NativeSelect } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

const options = (
  <>
    <option value="" disabled>
      Choose a country
    </option>
    <option value="in">India</option>
    <option value="id">Indonesia</option>
    <option value="ie">Ireland</option>
  </>
);

/** Every state on the Native select sheet: default, focus, invalid and disabled. */
export function NativeSelectStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="default">
        <NativeSelect aria-label="Country" defaultValue="in">
          {options}
        </NativeSelect>
      </Panel>
      <Panel label="focus">
        <NativeSelect aria-label="Country" defaultValue="in" data-state-focus="">
          {options}
        </NativeSelect>
      </Panel>
      <Panel label="invalid">
        <NativeSelect aria-label="Country" defaultValue="" invalid errorMessage="Pick a country">
          {options}
        </NativeSelect>
      </Panel>
      <Panel label="disabled">
        <NativeSelect aria-label="Country" defaultValue="in" disabled>
          {options}
        </NativeSelect>
      </Panel>
      <Panel label="floating, empty">
        <Field label="Country" labelPlacement="floating">
          <NativeSelect defaultValue="">{options}</NativeSelect>
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Country" labelPlacement="floating">
          <NativeSelect defaultValue="in">{options}</NativeSelect>
        </Field>
      </Panel>
    </div>
  );
}
