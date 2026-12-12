"use client";

import { type ReactNode, useState } from "react";
import { Field } from "../field";
import { Combobox } from ".";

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
    <div className="relative min-h-40">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

const countries = ["Australia", "British Indian Ocean", "Iceland", "India", "Indonesia"].map(
  (label) => ({ value: label.toLowerCase().replaceAll(" ", "-"), label }),
);

const frameworks = ["React", "Tailwind", "Vue"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

/** Every state on the Combobox sheet: filtering, multiple (chips) and no results. */
export function ComboboxStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="filtering" wide>
        <Inline>
          {(container) => (
            <Combobox
              items={countries}
              aria-label="Country"
              defaultValue="india"
              defaultInputValue="Ind"
              defaultOpen
              data-state-focus=""
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="multiple">
        <Combobox
          items={frameworks}
          aria-label="Frameworks"
          multiple
          defaultValue={["react", "tailwind"]}
          placeholder="Add…"
        />
      </Panel>
      <Panel label="no results">
        <Inline>
          {(container) => (
            <Combobox
              items={countries}
              aria-label="Country"
              defaultInputValue="Narnia"
              emptyMessage={'No countries match "{query}"'}
              defaultOpen
              data-state-focus=""
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="floating, empty">
        <Field label="Country" labelPlacement="floating">
          <Combobox items={countries} />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Country" labelPlacement="floating">
          <Combobox items={countries} defaultValue="india" defaultInputValue="India" />
        </Field>
      </Panel>
    </div>
  );
}
