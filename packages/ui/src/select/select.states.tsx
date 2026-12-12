"use client";

import { type ReactNode, useState } from "react";
import { Field } from "../field";
import { Select, SelectGroup, SelectItem, SelectSeparator } from ".";

function Panel({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <section
      className={
        wide
          ? "col-span-2 flex flex-col gap-3 rounded-card border border-border p-4"
          : "flex flex-col gap-3 rounded-card border border-border p-4"
      }
    >
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Renders the open popup inside the panel, so it takes the panel's look and shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative min-h-56">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

const planItems = (
  <>
    <SelectGroup label="Plans">
      <SelectItem value="free">Free</SelectItem>
      <SelectItem value="pro">Pro</SelectItem>
      <SelectItem value="team">Team</SelectItem>
    </SelectGroup>
    <SelectSeparator />
    <SelectItem value="enterprise" disabled>
      Enterprise
    </SelectItem>
  </>
);

/** Every state on the Select sheet: placeholder, selected, focus, invalid, open and disabled. */
export function SelectStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="placeholder">
        <Select aria-label="Plan" placeholder="Choose a plan">
          {planItems}
        </Select>
      </Panel>
      <Panel label="selected">
        <Select aria-label="Plan" defaultValue="team">
          {planItems}
        </Select>
      </Panel>
      <Panel label="focus">
        <Select aria-label="Plan" defaultValue="team" data-state-focus="">
          {planItems}
        </Select>
      </Panel>
      <Panel label="invalid">
        <Select aria-label="Plan" placeholder="Choose a plan" invalid errorMessage="Pick a plan">
          {planItems}
        </Select>
      </Panel>
      <Panel label="open" wide>
        <Inline>
          {(container) => (
            <Select aria-label="Plan" defaultValue="team" defaultOpen container={container}>
              {planItems}
            </Select>
          )}
        </Inline>
      </Panel>
      <Panel label="disabled">
        <Select aria-label="Plan" defaultValue="team" disabled>
          {planItems}
        </Select>
      </Panel>
      <Panel label="floating, empty">
        <Field label="Plan" labelPlacement="floating">
          <Select placeholder="Choose a plan">{planItems}</Select>
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Plan" labelPlacement="floating">
          <Select defaultValue="pro">{planItems}</Select>
        </Field>
      </Panel>
    </div>
  );
}
