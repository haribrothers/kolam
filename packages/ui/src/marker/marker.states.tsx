import type { ReactNode } from "react";
import { SummaryIcon } from "../../demo/icons";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Marker } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex min-h-16 flex-col justify-center">{children}</div>
    </section>
  );
}

/** Every state on the Chat & code sheet: status running and done, two separators, a note and a bordered row. */
export function MarkerStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="status · running">
        <Marker variant="status" state="running" label="Searching the docs…" />
      </Panel>
      <Panel label="status · done">
        <Marker variant="status" state="done" label="Searched 12 pages in 2.4 s" />
      </Panel>
      <Panel label="separator · day">
        <Marker variant="separator" label="Today" />
      </Panel>
      <Panel label="separator · new">
        <Marker variant="separator" tone="accent" label="3 new messages" />
      </Panel>
      <Panel label="note">
        <Marker
          variant="note"
          icon={<Avatar size="xs" name="Asha Kumar" />}
          label={
            <>
              <b>Asha Kumar</b> joined the chat · 10:31
            </>
          }
        />
      </Panel>
      <Panel label="bordered row">
        <Marker
          variant="bordered"
          icon={<SummaryIcon />}
          label="Earlier messages were summarised to keep the reply fast."
          action={
            <Button variant="ghost" size="sm">
              Show summary
            </Button>
          }
        />
      </Panel>
    </div>
  );
}
