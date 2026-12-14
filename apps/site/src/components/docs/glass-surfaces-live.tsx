"use client";

import { Toolbar, ToolbarButton } from "@internal/ui/components/toolbar";
import { useEffect, useRef } from "react";
import { chromeBackdrop, type GlassBackdrop } from "./glass-backdrops";

const lines = [70, 88, 60, 80, 74, 66, 84, 58, 78, 90, 62, 72, 86, 64, 76, 82, 68, 56];

/**
 * A small page in the Glass look whose Acme header is chrome in its own scroll area
 * (`data-chrome="nearest"`): it turns more solid as the lines scroll under it. `scrolledBy` starts
 * the area that far down.
 */
export function ChromeScrollBox({ scrolledBy = 0, label }: { scrolledBy?: number; label: string }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = scrolledBy;
  }, [scrolledBy]);
  return (
    <section
      ref={box}
      data-look="glass"
      data-glass-scroll={scrolledBy > 0 ? "scrolled" : "top"}
      aria-label={label}
      // The area scrolls with the keyboard too.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area takes focus so arrow keys scroll it
      tabIndex={0}
      className="relative h-37.5 overflow-y-auto overscroll-contain rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ background: chromeBackdrop }}
    >
      <div
        data-chrome="nearest"
        className="sticky top-0 z-10 flex h-8.5 items-center gap-2 whitespace-nowrap border-border border-b bg-background px-3 font-semibold text-foreground text-xs"
      >
        Acme
        <span className="ms-1.5 font-medium">Overview</span>
        <span className="min-w-0 truncate font-normal text-muted-foreground">Invoices</span>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-2 px-3.5 pt-2.5 pb-4">
        {lines.map((width, index) => (
          <span
            key={index}
            className={`h-2 rounded-xs ${index < 2 ? "bg-foreground/20" : "bg-foreground/15"}`}
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    </section>
  );
}

function PreviousIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h2v14H7zM20 5v14L10 12z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15 5h2v14h-2zM4 5v14l10-7z" />
    </svg>
  );
}

/** The floating playback toolbar over a picture. */
export function PlaybackToolbar({ label }: { label: string }) {
  return (
    <Toolbar aria-label={label} variant="floating">
      <ToolbarButton aria-label="Previous">
        <PreviousIcon />
      </ToolbarButton>
      <ToolbarButton aria-label="Pause">
        <PauseIcon />
      </ToolbarButton>
      <ToolbarButton aria-label="Next">
        <NextIcon />
      </ToolbarButton>
    </Toolbar>
  );
}

/**
 * A picture marked with its backdrop hint, in the Glass look, with the real floating toolbar over
 * it.
 */
export function HintedPicture({ backdrop }: { backdrop: GlassBackdrop }) {
  return (
    <div
      data-look="glass"
      data-backdrop={backdrop.hint}
      data-glass-backdrop={backdrop.id}
      className={`relative h-37.5 overflow-hidden rounded-lg ${backdrop.bordered ? "border border-border" : ""}`}
      style={{ background: backdrop.background }}
    >
      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        <PlaybackToolbar label={`Playback over ${backdrop.label}`} />
      </div>
    </div>
  );
}
