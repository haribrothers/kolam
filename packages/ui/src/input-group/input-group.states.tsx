import type { ReactNode } from "react";
import { SearchIcon } from "../../demo/icons";
import { Button } from "../button";
import { Field } from "../field";
import { InputGroup } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  );
}

const kbd = "rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs";

/** Every state on the Input group sheet: text addons, icon and shortcut, button, focus, invalid. */
export function InputGroupStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="text addons">
        <InputGroup aria-label="Website" start="https://" end=".dev" defaultValue="acme" />
      </Panel>
      <Panel label="icon + shortcut">
        <InputGroup
          aria-label="Search docs"
          placeholder="Search docs"
          start={<SearchIcon />}
          end={
            <span aria-hidden="true" className="flex gap-1">
              <kbd className={kbd}>⌘</kbd>
              <kbd className={kbd}>K</kbd>
            </span>
          }
        />
      </Panel>
      <Panel label="attached button">
        <InputGroup aria-label="Email" defaultValue="maya@acme.dev" end={<Button>Invite</Button>} />
      </Panel>
      <Panel label="focus">
        <InputGroup
          aria-label="Monthly price"
          defaultValue="1,200"
          start="₹"
          end="per month"
          startInName
          endInName
          data-state-focus=""
        />
      </Panel>
      <Panel label="invalid">
        <InputGroup aria-label="Website" start="https://" defaultValue="acme dev" invalid />
      </Panel>
      <Panel label="sizes">
        <InputGroup aria-label="Small" size="sm" start="@" defaultValue="maya" />
        <InputGroup aria-label="Medium" start="@" defaultValue="maya" />
        <InputGroup aria-label="Large" size="lg" start="@" defaultValue="maya" />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Website" labelPlacement="floating">
          <InputGroup start="https://" end=".dev" />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Search docs" labelPlacement="floating">
          <InputGroup type="search" start={<SearchIcon />} defaultValue="Button" />
        </Field>
      </Panel>
    </div>
  );
}
