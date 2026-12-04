import type { ReactNode } from "react";
import { ColorPicker } from ".";

// Sample colours from the sheet. They are user data shown by the picker, not styling.
const [ink, orange, amber, green, blue, plum] = [
  "1C1917",
  "E0502A",
  "E8A317",
  "2F7A5B",
  "2F6FB0",
  "A3306E",
].map((code) => `#${code}`) as [string, string, string, string, string, string];
const swatches = [ink, orange, amber, green, blue, plum];
const white = `#${"FFFFFF"}`;

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-start gap-3">{children}</div>
    </section>
  );
}

/** Every state on the colour picker sheet: trigger, focus, the open panel, opacity, contrast levels and disabled. */
export function ColorPickerStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="trigger">
        <div className="w-60">
          <ColorPicker aria-label="Accent" defaultValue={orange} />
        </div>
      </Panel>
      <Panel label="focus">
        <div className="w-60">
          <ColorPicker aria-label="Accent" defaultValue={blue} data-state-focus="" />
        </div>
      </Panel>
      <Panel label="open">
        <ColorPicker
          variant="inline"
          aria-label="Accent"
          defaultValue={orange}
          swatches={swatches}
          contrastAgainst={white}
        />
      </Panel>
      <Panel label="with opacity">
        <ColorPicker variant="inline" aria-label="Overlay" defaultValue={`${blue}99`} alpha />
      </Panel>
      <Panel label="contrast">
        <ColorPicker
          variant="inline"
          aria-label="Text"
          defaultValue={ink}
          contrastAgainst={white}
        />
        <ColorPicker
          variant="inline"
          aria-label="Text"
          defaultValue={amber}
          contrastAgainst={white}
        />
      </Panel>
      <Panel label="disabled">
        <div className="w-60">
          <ColorPicker aria-label="Accent" defaultValue={green} disabled />
        </div>
      </Panel>
      <Panel label="swatch picked">
        <ColorPicker variant="inline" aria-label="Accent" defaultValue={plum} swatches={swatches} />
      </Panel>
    </div>
  );
}
