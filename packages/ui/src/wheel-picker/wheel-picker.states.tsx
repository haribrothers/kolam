import type { ReactNode } from "react";
import { WheelPicker } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

const sizes = ["XS", "S", "M", "L", "XL", "XXL"];

/** The wheel with each way of marking the chosen row, 3 and 7 rows, and disabled. */
export function WheelPickerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="band, lines and accent">
        <WheelPicker label="Size" options={sizes} defaultValue="M" className="w-20" />
        <WheelPicker
          label="Size"
          options={sizes}
          defaultValue="M"
          highlight="lines"
          className="w-20"
        />
        <WheelPicker
          label="Size"
          options={sizes}
          defaultValue="M"
          highlight="accent"
          className="w-20"
        />
      </Panel>
      <Panel label="3 rows, 7 rows on a loop, and disabled">
        <WheelPicker label="Size" options={sizes} defaultValue="L" visible={3} className="w-20" />
        <WheelPicker
          label="Size"
          options={sizes}
          defaultValue="XS"
          visible={7}
          loop
          className="w-20"
        />
        <WheelPicker label="Size" options={sizes} defaultValue="S" disabled className="w-20" />
      </Panel>
    </div>
  );
}
