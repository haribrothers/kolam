import type { ReactNode } from "react";
import { ArrowRightIcon, PlusIcon, UploadIcon } from "../../demo/icons";
import { Button } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Button sheet: variants, sizes, hover, focus, pressed, disabled, loading, icons. */
export function ButtonStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="variants">
        <Button>Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button variant="link">Learn more</Button>
      </Panel>
      <Panel label="sizes">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Add">
          <PlusIcon />
        </Button>
      </Panel>
      <Panel label="hover">
        <Button data-state-hover="">Save</Button>
        <Button variant="secondary" data-state-hover="">
          Cancel
        </Button>
      </Panel>
      <Panel label="focus">
        <Button data-state-focus="">Save</Button>
      </Panel>
      <Panel label="pressed">
        <Button data-state-pressed="">Save</Button>
      </Panel>
      <Panel label="disabled">
        <Button disabled>Save</Button>
        <Button variant="outline" disabled>
          Cancel
        </Button>
      </Panel>
      <Panel label="loading">
        <Button loading>Saving</Button>
      </Panel>
      <Panel label="with icons">
        <Button variant="outline" startIcon={<UploadIcon />}>
          Upload
        </Button>
        <Button endIcon={<ArrowRightIcon />}>Next</Button>
      </Panel>
    </div>
  );
}
