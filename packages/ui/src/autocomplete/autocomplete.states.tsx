"use client";

import { type ReactNode, useState } from "react";
import { GlobeIcon } from "../../demo/icons";
import { Field } from "../field";
import { Autocomplete } from ".";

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

const places = ["Marina Beach, Chennai", "Marine Drive, Mumbai", "Margao, Goa"];
const suggest = (query: string) =>
  places.filter((place) => place.toLowerCase().includes(query.toLowerCase()));
/** Never answers, so the loading row stays. */
const pending = () => new Promise<string[]>(() => {});

/** Every state on the Autocomplete sheet: suggestions, loading and free text. */
export function AutocompleteStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="suggestions" wide>
        <Inline>
          {(container) => (
            <Autocomplete
              aria-label="Place"
              getSuggestions={suggest}
              suggestionIcon={<GlobeIcon />}
              defaultValue="Mar"
              defaultOpen
              data-state-focus=""
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="loading">
        <Inline>
          {(container) => (
            <Autocomplete
              aria-label="Place"
              getSuggestions={pending}
              defaultValue="Kochi"
              defaultOpen
              data-state-focus=""
              container={container}
            />
          )}
        </Inline>
      </Panel>
      <Panel label="free text">
        <Autocomplete
          aria-label="Place"
          getSuggestions={suggest}
          defaultValue="Studio 4, Indiranagar"
        />
        <p className="caption text-muted-foreground">Not in the list. That's fine.</p>
      </Panel>
      <Panel label="floating, empty">
        <Field label="Meeting place" labelPlacement="floating">
          <Autocomplete getSuggestions={suggest} />
        </Field>
      </Panel>
      <Panel label="floating, filled">
        <Field label="Meeting place" labelPlacement="floating">
          <Autocomplete getSuggestions={suggest} defaultValue="Kochi, Kerala" />
        </Field>
      </Panel>
    </div>
  );
}
