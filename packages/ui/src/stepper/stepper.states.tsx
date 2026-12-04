import type { ReactNode } from "react";
import { Stepper } from ".";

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

const setup = [{ label: "Account" }, { label: "Team" }, { label: "Theme" }];

/** Every state on the Stepper sheet: horizontal, with error, clickable with focus, vertical. */
export function StepperStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="horizontal" wide>
        <Stepper aria-label="Workspace setup" steps={setup} current={1} />
      </Panel>
      <Panel label="with error">
        <Stepper
          aria-label="Checkout"
          orientation="vertical"
          steps={[
            { label: "Details", status: "complete" },
            { label: "Payment", status: "error", description: "Card was declined" },
            { label: "Review", status: "upcoming" },
          ]}
        />
      </Panel>
      <Panel label="clickable" wide>
        <Stepper aria-label="Workspace setup" steps={setup} current={2} clickable />
      </Panel>
      <Panel label="vertical with descriptions">
        <Stepper
          aria-label="Import"
          orientation="vertical"
          current={1}
          steps={[
            { label: "Upload", description: "contacts.csv" },
            { label: "Map columns", description: "4 of 6 matched" },
            { label: "Import", status: "skipped" },
          ]}
        />
      </Panel>
    </div>
  );
}
