"use client";

import { Button } from "@internal/ui/components/button";
import { MotionConfig } from "@kolamui/motion";
import { useId } from "react";
import { glassBackdrops } from "@/components/docs/glass-backdrops";
import { PlaybackToolbar } from "@/components/docs/glass-surfaces-live";

const nightBus = glassBackdrops.find((backdrop) => backdrop.id === "night-bus");

/**
 * The glass effects' live scene: the Night bus picture in the Glass look, with a real `data-chrome`
 * app header, the "Delete invoice?" dialog's content shown in place (not opened as a modal, so it
 * never takes focus from the page) and a real floating toolbar. The glass refraction and specular
 * effects find these layers the way they find them in an app.
 */
export function GlassEffectScene({ reduced }: { reduced: boolean }) {
  const title = useId();
  const description = useId();
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <div
        data-testid="glass-scene"
        data-look="glass"
        data-backdrop={nightBus?.hint}
        className="relative isolate flex min-h-104 flex-col overflow-hidden text-foreground sm:min-h-0 sm:h-96"
        style={{ background: nightBus?.background }}
      >
        {/* Chrome in its own area, so it keeps its see-through value as the docs page scrolls. */}
        <header
          data-chrome="nearest"
          data-mode="dark"
          className="flex h-11 shrink-0 items-center gap-4 border-border border-b px-4 font-semibold text-foreground text-sm"
        >
          Acme
          <nav
            aria-label="Sample sections"
            className="flex gap-4 font-normal text-muted-foreground"
          >
            <span className="font-medium text-foreground">Overview</span>
            <span>Invoices</span>
            <span>Customers</span>
          </nav>
        </header>
        <div className="flex flex-1 flex-col items-center gap-6 px-4 pt-6 pb-14 sm:block sm:p-0">
          <section
            data-slot="dialog-content"
            aria-labelledby={title}
            aria-describedby={description}
            className="flex w-full max-w-80 flex-col gap-4 rounded-[var(--dialog-radius,var(--overlay-radius,var(--radius-overlay)))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] bg-[var(--overlay-bg,var(--popover))] p-5 text-foreground text-sm shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)] sm:absolute sm:end-8 sm:top-18"
          >
            <div className="flex flex-col gap-1.5">
              <p id={title} className="font-semibold text-base text-foreground">
                Delete invoice?
              </p>
              <p id={description} className="text-muted-foreground text-sm">
                INV-1042 will be deleted for everyone. You can't undo this.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm">
                Cancel
              </Button>
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            </div>
          </section>
          <div className="flex justify-center sm:absolute sm:inset-x-0 sm:bottom-12">
            <PlaybackToolbar label="Playback" />
          </div>
        </div>
        <span
          data-mode="dark"
          className="absolute start-3 bottom-3 rounded-full bg-background/70 px-2.5 py-1 font-medium text-foreground text-xs"
        >
          {nightBus?.label} · {nightBus?.hint} backdrop
        </span>
      </div>
    </MotionConfig>
  );
}
