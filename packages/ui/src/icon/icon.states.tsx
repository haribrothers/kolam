import { IconProvider } from "@kolamui/icons";
import { phosphor } from "@kolamui/icons/phosphor";
import { tabler } from "@kolamui/icons/tabler";
import type { ReactNode } from "react";
import { Button } from "../button";
import { Icon } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-end gap-5">{children}</div>
    </section>
  );
}

function Captioned({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      {children}
      <span className="caption font-mono text-muted-foreground">{caption}</span>
    </div>
  );
}

/**
 * Every state on the Icon sheet: the sizes, the stroke widths, right-to-left, one name in any
 * pack, and icons inside buttons.
 */
export function IconStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="sizes">
        <Captioned caption="sm 14">
          <Icon name="calendar" size="sm" />
        </Captioned>
        <Captioned caption="md 16">
          <Icon name="calendar" />
        </Captioned>
        <Captioned caption="lg 20">
          <Icon name="calendar" size="lg" />
        </Captioned>
        <Captioned caption="32">
          <Icon name="calendar" size={32} />
        </Captioned>
      </Panel>
      <Panel label="stroke 1 · 2 · 3">
        <Icon name="calendar" size={24} strokeWidth={1} />
        <Icon name="calendar" size={24} strokeWidth={2} />
        <Icon name="calendar" size={24} strokeWidth={3} />
      </Panel>
      <Panel label="right-to-left">
        <Captioned caption="ltr">
          <span dir="ltr">
            <Icon name="arrow-right" size="lg" />
          </span>
        </Captioned>
        <Captioned caption="rtl">
          <span dir="rtl">
            <Icon name="arrow-right" size="lg" />
          </span>
        </Captioned>
      </Panel>
      <Panel label="one name, any pack">
        <Captioned caption="Lucide">
          <Icon name="heart" size="lg" />
        </Captioned>
        <Captioned caption="Phosphor fill">
          <IconProvider pack={phosphor} iconStyle="fill">
            <Icon name="heart" size="lg" />
          </IconProvider>
        </Captioned>
        <Captioned caption="Tabler">
          <IconProvider pack={tabler}>
            <Icon name="heart" size="lg" />
          </IconProvider>
        </Captioned>
      </Panel>
      <div className="col-span-2">
        <Panel label="in a button, with a label">
          <Button startIcon={<Icon name="download" />}>Download</Button>
          <Button variant="outline" size="icon" aria-label="Settings">
            <Icon name="settings" />
          </Button>
          <span className="caption font-mono text-muted-foreground">icon-only: aria-label</span>
        </Panel>
      </div>
    </div>
  );
}
