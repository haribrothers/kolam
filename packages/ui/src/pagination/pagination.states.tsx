"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Pagination } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Shows the focus ring on the page button with this text, as keyboard focus would. */
function FocusOn({ text, children }: { text: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const button = [...(ref.current?.querySelectorAll("button") ?? [])].find(
      (element) => element.textContent === text,
    );
    button?.setAttribute("data-state-focus", "");
  }, [text]);
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Pagination sheet: numbered, focus on a page, compact. */
export function PaginationStates() {
  return (
    <div className="grid max-w-5xl grid-cols-3 gap-4">
      <Panel label="numbered">
        <Pagination page={2} pageCount={10} />
      </Panel>
      <Panel label="focus">
        <FocusOn text="3">
          <Pagination aria-label="Pagination, focus" page={2} pageCount={3} />
        </FocusOn>
      </Panel>
      <Panel label="compact">
        <Pagination aria-label="Pagination, compact" variant="compact" page={2} pageCount={10} />
      </Panel>
    </div>
  );
}
