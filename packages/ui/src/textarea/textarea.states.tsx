import type { ReactNode } from "react";
import { Field } from "../field";
import { Textarea } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  );
}

/** Every state on the Textarea sheet: empty, with a counter, focus and invalid. */
export function TextareaStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="empty">
        <Textarea aria-label="About your project" placeholder="Tell us about your project…" />
      </Panel>
      <Panel label="with counter">
        <Textarea
          aria-label="About your project"
          maxLength={280}
          defaultValue="We sell handmade notebooks and want a calm, paperlike look"
        />
      </Panel>
      <Panel label="focus">
        <Textarea aria-label="Product" defaultValue="Hand-bound notebooks" data-state-focus="" />
      </Panel>
      <Panel label="invalid">
        <Textarea aria-label="Summary" invalid defaultValue="Hi" />
        <p className="text-danger-text text-xs">Write at least 20 characters</p>
      </Panel>
      <Panel label="auto-grow">
        <Textarea
          aria-label="Notes"
          autoGrow
          defaultValue={"Line one\nLine two\nLine three\nLine four\nLine five"}
        />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Message" labelPlacement="floating">
          <Textarea />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Message" labelPlacement="floating">
          <Textarea defaultValue="Can we move the launch to Friday?" />
        </Field>
      </Panel>
    </div>
  );
}
