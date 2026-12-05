import type { ReactNode } from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  BoldIcon,
  ItalicIcon,
  ListIcon,
  UnderlineIcon,
} from "../../demo/icons";
import { ToggleGroup, ToggleGroupItem } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

function TextStyle({
  type,
  value,
  focus,
}: {
  type: "single" | "multiple";
  value: string | string[];
  focus?: string;
}) {
  return (
    <ToggleGroup type={type} defaultValue={value} aria-label="Text style">
      <ToggleGroupItem value="bold" aria-label="Bold">
        <BoldIcon />
      </ToggleGroupItem>
      <ToggleGroupItem
        value="italic"
        aria-label="Italic"
        data-state-focus={focus === "italic" ? "" : undefined}
      >
        <ItalicIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="underline" aria-label="Underline">
        <UnderlineIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="list" aria-label="Bulleted list">
        <ListIcon />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

/** Every state on the Toggle group sheet: single, multiple, focus, a disabled item, outline. */
export function ToggleGroupStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="single">
        <TextStyle type="single" value="bold" />
      </Panel>
      <Panel label="multiple">
        <TextStyle type="multiple" value={["bold", "underline"]} />
      </Panel>
      <Panel label="focus">
        <TextStyle type="single" value="bold" focus="italic" />
      </Panel>
      <Panel label="disabled item">
        <ToggleGroup type="single" defaultValue="left" aria-label="Text alignment">
          <ToggleGroupItem value="left" aria-label="Align left">
            <AlignLeftIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" aria-label="Align centre" disabled>
            <AlignCenterIcon />
          </ToggleGroupItem>
        </ToggleGroup>
      </Panel>
      <Panel label="outline">
        <ToggleGroup type="single" variant="outline" defaultValue="week" aria-label="Range">
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
          <ToggleGroupItem value="month">Month</ToggleGroupItem>
        </ToggleGroup>
      </Panel>
      <Panel label="sizes">
        <ToggleGroup type="single" size="sm" defaultValue="a" aria-label="Small">
          <ToggleGroupItem value="a">sm</ToggleGroupItem>
          <ToggleGroupItem value="b">sm</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup type="single" size="lg" defaultValue="a" aria-label="Large">
          <ToggleGroupItem value="a">lg</ToggleGroupItem>
          <ToggleGroupItem value="b">lg</ToggleGroupItem>
        </ToggleGroup>
      </Panel>
    </div>
  );
}
