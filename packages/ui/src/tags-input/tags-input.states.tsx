"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Field } from "../field";
import { TagsInput } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Presses Enter on the typed duplicate once, so the panel shows the duplicate message. */
function Duplicate() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const input = ref.current?.querySelector("input");
    input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }, []);
  return (
    <div ref={ref}>
      <TagsInput aria-label="Topics" defaultValue={["react"]} defaultInputValue="react" />
    </div>
  );
}

/** Every state on the Tags input sheet: default, focus, duplicate and limit reached. */
export function TagsInputStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="default">
        <TagsInput aria-label="Topics" defaultValue={["react", "tailwind"]} />
      </Panel>
      <Panel label="focus">
        <TagsInput
          aria-label="Topics"
          defaultValue={["react", "motion"]}
          defaultInputValue="des"
          data-state-focus=""
        />
      </Panel>
      <Panel label="duplicate">
        <Duplicate />
      </Panel>
      <Panel label="limit reached">
        <TagsInput aria-label="Topics" max={3} defaultValue={["ui", "docs", "cli"]} />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Topics" labelPlacement="floating">
          <TagsInput />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Topics" labelPlacement="floating">
          <TagsInput defaultValue={["react", "tailwind"]} />
        </Field>
      </Panel>
    </div>
  );
}
