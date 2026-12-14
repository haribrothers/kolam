import type { ReactNode } from "react";
import { SearchIcon } from "../../demo/icons";
import { Field } from "../field";
import { Input } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </section>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs">
      {children}
    </kbd>
  );
}

/** Every state on the Input sheet: empty, filled, hover, focus, invalid, disabled, icon, password. */
export function InputStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="empty">
        <Input aria-label="Email" placeholder="you@company.com" />
      </Panel>
      <Panel label="filled">
        <Input aria-label="Email" defaultValue="maya@acme.dev" />
      </Panel>
      <Panel label="hover">
        <Input aria-label="Email" placeholder="you@company.com" data-state-hover="" />
      </Panel>
      <Panel label="focus">
        <Input aria-label="Email" defaultValue="maya@ac" data-state-focus="" />
      </Panel>
      <Panel label="invalid">
        <Input aria-label="Work email" defaultValue="maya@" invalid />
        <p className="text-danger-text text-xs">Enter a full email address</p>
      </Panel>
      <Panel label="disabled">
        <Input aria-label="Email" defaultValue="maya@acme.dev" disabled />
      </Panel>
      <Panel label="with icon">
        <Input
          aria-label="Search"
          placeholder="Search"
          start={<SearchIcon />}
          end={
            <span aria-hidden="true" className="flex gap-0.5 pe-1">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          }
        />
      </Panel>
      <Panel label="password">
        <Input aria-label="Password" type="password" defaultValue="correcthorse" />
      </Panel>
      <Panel label="with clear button">
        <Input aria-label="Search" type="search" clearable defaultValue="Button" />
      </Panel>
      <Panel label="sizes">
        <Input aria-label="Small" size="sm" placeholder="sm 32" />
        <Input aria-label="Medium" placeholder="md 38" />
        <Input aria-label="Large" size="lg" placeholder="lg 44" />
      </Panel>
      <Panel label="floating, empty">
        <Field label="Email" labelPlacement="floating">
          <Input type="email" />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Email" labelPlacement="floating">
          <Input type="email" defaultValue="maya@acme.dev" />
        </Field>
      </Panel>
    </div>
  );
}
