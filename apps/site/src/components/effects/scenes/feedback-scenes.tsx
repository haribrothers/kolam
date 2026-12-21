"use client";

import { Button } from "@internal/ui/components/button";
import { HoldToConfirm } from "@internal/ui/components/hold-to-confirm";
import { PetalBurst, type PetalBurstHandle } from "@internal/ui/components/petal-burst";
import { RangoliBloom, type RangoliBloomHandle } from "@internal/ui/components/rangoli-bloom";
import { SwipeActions } from "@internal/ui/components/swipe-actions";
import { MotionConfig } from "@kolamui/motion";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Bar, Browser } from "../../scenes/parts";
import type { GalleryScene, SceneProps } from "./scenes";

/** An app page with one card in the middle, where the item does its work. */
function AppCard({ children }: { children: ReactNode }) {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div className="flex h-8 shrink-0 items-center gap-2.5 border-border border-b px-3.5">
        <Bar w="w-9" tone="strong" />
        <span className="ms-auto flex items-center gap-2.5">
          <Bar w="w-6" />
          <span className="size-4 rounded-full bg-border" />
        </span>
      </div>
      <div className="flex flex-1 items-start justify-center p-4">{children}</div>
    </Browser>
  );
}

/**
 * A first publish: as the card plays the rangoli opens round the Publish button once; the poster
 * shows it finished. The button blooms it again.
 */
function BloomScene({ playing }: SceneProps) {
  const bloom = useRef<RangoliBloomHandle>(null);
  useEffect(() => {
    const timer = setTimeout(() => bloom.current?.bloom(), playing ? 200 : 0);
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <AppCard>
      <MotionConfig reducedMotion={playing ? "user" : "always"}>
        <div className="mt-4 flex w-56 flex-col items-center rounded-card border border-border bg-surface px-4 py-3">
          <span className="font-semibold text-foreground text-xs">Theme ready</span>
          {/* Room round the button, so the petals frame it and stay clear of the words. */}
          <div className="flex h-32 w-full items-center justify-center">
            <RangoliBloom ref={bloom} size="sm">
              <Button size="sm" onClick={(event) => bloom.current?.bloom(event)}>
                Publish
              </Button>
            </RangoliBloom>
          </div>
        </div>
      </MotionConfig>
    </AppCard>
  );
}

/** Invites sent: petals burst from the button as the card plays, and on each press. */
function BurstScene({ playing }: SceneProps) {
  const petals = useRef<PetalBurstHandle>(null);
  useEffect(() => {
    if (!playing) return;
    const button = petals.current?.querySelector("button") ?? undefined;
    const timer = setTimeout(() => petals.current?.burst(button), 200);
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <AppCard>
      <PetalBurst ref={petals} count={20} power={80} className="mt-6">
        <div className="flex w-52 flex-col items-center gap-2 rounded-card border border-border bg-surface px-4 py-5">
          <span className="font-semibold text-foreground text-xs">Invite your team</span>
          <Button size="sm" onClick={(event) => petals.current?.burst(event)}>
            Send invites
          </Button>
        </div>
      </PetalBurst>
    </AppCard>
  );
}

/** Archiving a menu: as the card plays the button is held until it fills; it can be held for real. */
function HoldScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const button = box.current?.querySelector("button");
    const down = setTimeout(
      () => button?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })),
      200,
    );
    const up = setTimeout(
      () => button?.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true })),
      1500,
    );
    return () => {
      clearTimeout(down);
      clearTimeout(up);
    };
  }, [playing]);
  return (
    <AppCard>
      <div
        ref={box}
        data-poster={playing ? undefined : ""}
        className="mt-6 flex w-52 flex-col items-center gap-2 rounded-card border border-border bg-surface px-4 py-5"
      >
        <span className="font-semibold text-foreground text-xs">Autumn menu</span>
        <HoldToConfirm size="sm" doneLabel="Archived" onConfirm={() => setDone((n) => n + 1)}>
          Hold to archive
        </HoldToConfirm>
        <span className="sr-only" aria-live="polite">
          {done > 0 ? "Menu archived" : ""}
        </span>
      </div>
    </AppCard>
  );
}

const rows = ["Saffron Cafe", "Peacock Pay", "Lotus Studio"];

/** An inbox: as the card plays the first row is swiped open on its actions, then closes again. */
function SwipeScene({ playing }: SceneProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!playing) return;
    const row = list.current?.querySelector<HTMLElement>("[data-slot=swipe-actions-row]");
    if (!row || typeof PointerEvent !== "function") return;
    const box = row.getBoundingClientRect();
    const touch = (type: string, x: number) =>
      row.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerId: 7,
          pointerType: "touch",
          isPrimary: true,
          clientX: x,
          clientY: box.top + box.height / 2,
        }),
      );
    const start = box.left + box.width * 0.8;
    const timers = [0, 1, 2, 3, 4, 5, 6].map((step) =>
      setTimeout(
        () => (step === 0 ? touch("pointerdown", start) : touch("pointermove", start - step * 18)),
        200 + step * 40,
      ),
    );
    timers.push(setTimeout(() => touch("pointerup", start - 108), 480));
    const close = setTimeout(
      () => row.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })),
      1900,
    );
    return () => {
      for (const timer of [...timers, close]) clearTimeout(timer);
    };
  }, [playing]);
  return (
    <AppCard>
      <ul
        ref={list}
        className="m-0 mt-2 flex w-60 list-none flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface p-0"
      >
        {rows.map((from) => (
          <li key={from}>
            <SwipeActions
              moreLabel={`More actions for ${from}`}
              actions={[
                { label: "Archive", onSelect: () => {} },
                { label: "Delete", destructive: true, onSelect: () => {} },
              ]}
            >
              <div className="flex flex-col gap-1.5 px-3 py-2.5">
                <span className="font-medium text-foreground text-xs">{from}</span>
                <Bar w="w-28" />
              </div>
            </SwipeActions>
          </li>
        ))}
      </ul>
    </AppCard>
  );
}

/** The gallery scene of each feedback item here, by name. */
export const feedbackScenes: Readonly<Record<string, GalleryScene>> = {
  // The rings open within --duration-trace, and a moment on the finished rangoli.
  "rangoli-bloom": { Scene: BloomScene, plays: 1800 },
  // The petals fall away within 1.2 s.
  "petal-burst": { Scene: BurstScene, plays: 1600 },
  // Held for 1.2 s, then a moment on the done label.
  "hold-to-confirm": { Scene: HoldScene, plays: 2400 },
  // Swiped open, held a moment, then closed.
  "swipe-actions": { Scene: SwipeScene, plays: 2400 },
};
