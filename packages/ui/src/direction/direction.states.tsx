import type { ReactNode } from "react";
import { ChevronRightIcon } from "../../demo/icons";
import { Direction } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function Member({ name, title }: { name: string; title: string }) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-border bg-surface ps-3 pe-4 py-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-subtle font-semibold text-accent-text text-xs">
        AK
      </span>
      <span className="flex min-w-0 flex-1 flex-col text-start">
        <span className="font-medium text-sm">{name}</span>
        <span className="text-muted-foreground text-xs">{title}</span>
      </span>
      <span className="flex size-icon-md text-muted-foreground">
        <ChevronRightIcon />
      </span>
    </div>
  );
}

/** Every state on the Direction sheet: left to right and right to left. */
export function DirectionStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="left to right">
        <Direction dir="ltr">
          <Member name="Asha Kumar" title="Owner" />
        </Direction>
      </Panel>
      <Panel label="right to left">
        <Direction dir="rtl">
          <Member name="آشا كومار" title="مالكة" />
        </Direction>
      </Panel>
    </div>
  );
}
