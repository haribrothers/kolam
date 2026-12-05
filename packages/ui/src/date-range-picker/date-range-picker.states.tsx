"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { DateRangePicker, rangePresets } from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);
const today = day("2026-11-12");
const shared = { today, locale: "en-GB" } as const;
const chosen = { from: day("2026-11-09"), to: day("2026-11-14") };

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
      {children}
    </section>
  );
}

/** Types the text and leaves the field, so the picker shows its check. */
function Typed({ text, children }: { text: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // After the picker has settled, so its own first render doesn't replace the text.
    const timer = setTimeout(() => {
      const input = box.current?.querySelector("input");
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    }, 0);
    return () => clearTimeout(timer);
  }, [text]);
  return <div ref={box}>{children}</div>;
}

/** Renders the open popover inside the panel, so it shows in captures. */
function Open() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative h-100">
      {container ? (
        <DateRangePicker
          {...shared}
          aria-label="Open"
          defaultValue={chosen}
          presets={rangePresets(today)}
          defaultOpen
          container={container}
        />
      ) : null}
      <div ref={setContainer} />
    </div>
  );
}

/** Every state on the Date range picker sheet: open with presets, the trigger and invalid. */
export function DateRangePickerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="open" wide>
        <Open />
      </Panel>
      <Panel label="trigger">
        <DateRangePicker {...shared} aria-label="Trigger" defaultValue={chosen} />
      </Panel>
      <Panel label="invalid">
        <Typed text="14 Nov – 9 Nov 2026">
          <DateRangePicker {...shared} aria-label="Invalid" />
        </Typed>
      </Panel>
      <Panel label="focus">
        <DateRangePicker {...shared} aria-label="Focus" data-state-focus="" />
      </Panel>
    </div>
  );
}
