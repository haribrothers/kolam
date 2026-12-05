"use client";

import { type ReactNode, useState } from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  ListIcon,
  UnderlineIcon,
} from "../../demo/icons";
import { Toolbar, ToolbarButton, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup } from ".";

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
      <div className="flex flex-col items-center gap-3">{children}</div>
    </section>
  );
}

/** Renders the open More menu inside the panel, so it shows in captures. */
function Inline({ children }: { children: (container: HTMLElement) => ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative flex min-h-56 w-full flex-col items-start">
      {container ? children(container) : null}
      <div ref={setContainer} />
    </div>
  );
}

function Formatting({ focus }: { focus?: boolean }) {
  return (
    <>
      <ToolbarToggle aria-label="Bold" defaultPressed>
        <BoldIcon />
      </ToolbarToggle>
      <ToolbarToggle aria-label="Italic">
        <ItalicIcon />
      </ToolbarToggle>
      <ToolbarToggle aria-label="Underline" data-state-focus={focus ? "" : undefined}>
        <UnderlineIcon />
      </ToolbarToggle>
      <ToolbarSeparator />
      <ToolbarToggleGroup type="single" aria-label="Alignment" defaultValue="left">
        <ToolbarToggle value="left" aria-label="Align left">
          <AlignLeftIcon />
        </ToolbarToggle>
        <ToolbarToggle value="center" aria-label="Align center">
          <AlignCenterIcon />
        </ToolbarToggle>
        <ToolbarToggle value="right" aria-label="Align right">
          <AlignRightIcon />
        </ToolbarToggle>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Bulleted list">
        <ListIcon />
      </ToolbarButton>
    </>
  );
}

/** Every state on the Toolbar sheet: default with focus, hover, pressed, floating and overflow. */
export function ToolbarStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="default with focus">
        <Toolbar aria-label="Text formatting">
          <Formatting focus />
        </Toolbar>
      </Panel>
      <Panel label="hover and pressed">
        <Toolbar aria-label="Text formatting">
          <ToolbarButton aria-label="Bulleted list" data-state-hover="">
            <ListIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Align center" data-state-pressed="">
            <AlignCenterIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Undo" disabled>
            <AlignRightIcon />
          </ToolbarButton>
        </Toolbar>
      </Panel>
      <Panel label="floating">
        <Toolbar aria-label="Selection actions" variant="floating">
          <ToolbarButton>Copy</ToolbarButton>
          <ToolbarButton>Comment</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle aria-label="Bold">
            <BoldIcon />
          </ToolbarToggle>
        </Toolbar>
      </Panel>
      <Panel label="vertical">
        <Toolbar aria-label="Alignment" orientation="vertical">
          <ToolbarToggle aria-label="Bold" defaultPressed>
            <BoldIcon />
          </ToolbarToggle>
          <ToolbarToggle aria-label="Italic">
            <ItalicIcon />
          </ToolbarToggle>
          <ToolbarSeparator />
          <ToolbarButton aria-label="Bulleted list">
            <ListIcon />
          </ToolbarButton>
        </Toolbar>
      </Panel>
      <Panel label="overflow, More open" wide>
        <Inline>
          {(container) => (
            // Room before the toolbar, so the More menu lines up with its end on both primitives.
            <div className="ms-12 w-44">
              <Toolbar
                aria-label="Comment formatting"
                overflow
                defaultOverflowOpen
                container={container}
              >
                <Formatting />
              </Toolbar>
            </div>
          )}
        </Inline>
      </Panel>
    </div>
  );
}
