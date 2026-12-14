import { type ReactNode, useEffect, useRef } from "react";
import { Field } from "../field";
import { NumberField } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Forces the focus look on the input inside, which the number field renders itself. */
function FocusedInput({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("input:not([type=hidden])")?.setAttribute("data-state-focus", "");
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Number field sheet: default, focus, at minimum, with a unit and invalid. */
export function NumberFieldStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="default">
        <NumberField aria-label="Seats" defaultValue={4} min={1} />
      </Panel>
      <Panel label="focus">
        <FocusedInput>
          <NumberField aria-label="Seats" defaultValue={12} min={1} />
        </FocusedInput>
      </Panel>
      <Panel label="at minimum">
        <NumberField aria-label="Seats" defaultValue={1} min={1} />
      </Panel>
      <Panel label="with unit">
        <NumberField aria-label="Width" defaultValue={24} unit="px" />
      </Panel>
      <Panel label="invalid">
        <NumberField aria-label="Team size" defaultValue={140} error="Up to 100 seats" />
      </Panel>
      <Panel label="sizes">
        <NumberField aria-label="Small" defaultValue={4} size="sm" />
        <NumberField aria-label="Medium" defaultValue={4} />
        <NumberField aria-label="Large" defaultValue={4} size="lg" />
      </Panel>
      <Panel label="scrub">
        <NumberField label="Opacity" defaultValue={80} unit="%" scrub />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Seats" labelPlacement="floating">
          <NumberField min={1} />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Seats" labelPlacement="floating">
          <NumberField defaultValue={4} min={1} />
        </Field>
      </Panel>
    </div>
  );
}
