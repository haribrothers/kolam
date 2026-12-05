"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { DatePicker, type DatePickerProps, datePresets } from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);
const today = day("2026-11-12");
const shared = { today, locale: "en-GB" } as const;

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

/** Renders the open popup inside the panel, so it shows in captures. */
function Open(props: DatePickerProps) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative h-88">
      {container ? <DatePicker {...shared} {...props} defaultOpen container={container} /> : null}
      <div ref={setContainer} />
    </div>
  );
}

/**
 * Every state on the Date picker sheet: empty, filled, invalid, open and open with presets. Today
 * is 12 November 2026.
 */
export function DatePickerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="empty">
        <DatePicker {...shared} aria-label="Empty" />
      </Panel>
      <Panel label="filled">
        <DatePicker {...shared} aria-label="Filled" defaultValue={day("2026-11-18")} />
      </Panel>
      <Panel label="invalid">
        <Typed text="31/02/2026">
          <DatePicker {...shared} aria-label="Invalid" />
        </Typed>
      </Panel>
      <Panel label="open">
        <Open aria-label="Open" defaultValue={day("2026-11-18")} data-state-focus="" />
      </Panel>
      <Panel label="with presets" wide>
        <Open
          aria-label="With presets"
          defaultValue={day("2026-11-13")}
          presets={datePresets(today)}
        />
      </Panel>
      <Panel label="button only">
        <DatePicker {...shared} variant="button" aria-label="Button only" />
      </Panel>
      <Panel label="sizes">
        <DatePicker {...shared} size="sm" aria-label="Small" />
        <DatePicker {...shared} aria-label="Medium" />
        <DatePicker {...shared} size="lg" aria-label="Large" />
      </Panel>
    </div>
  );
}
