"use client";

import { Button } from "@internal/ui/components/button";
import { ScrollArea } from "@internal/ui/components/scroll-area";
import { Toggle } from "@internal/ui/components/toggle";
import { clickBurst } from "@internal/ui/effects/click-burst";
import { edgeBlur } from "@internal/ui/effects/edge-blur";
import { focusGlow } from "@internal/ui/effects/focus-glow";
import { glassRefraction } from "@internal/ui/effects/glass-refraction";
import { magnetic } from "@internal/ui/effects/magnetic";
import { ripple } from "@internal/ui/effects/ripple";
import { shine } from "@internal/ui/effects/shine";
import { specular } from "@internal/ui/effects/specular";
import { useEffect, useRef, useState } from "react";
import { glassBackdrops } from "@/components/docs/glass-backdrops";
import { PlaybackToolbar } from "@/components/docs/glass-surfaces-live";
import type { GalleryScene, SceneProps } from "./scenes";

const nightBus = glassBackdrops.find((backdrop) => backdrop.id === "night-bus");

/** How long one press of the ripple scene takes, in ms: the ink's 520 ms and a pause. */
const onePress = 1400;
/** How long the button holds its pressed look after a press, in ms. */
const pressedFor = 160;

/** Runs a component effect while `on`, as ThemeProvider would. */
function useEffectWhile(install: () => () => void, on: boolean) {
  useEffect(() => (on ? install() : undefined), [install, on]);
}

/**
 * A real "Save changes" button, still at rest. As it starts to play the button is pressed once, a
 * third of the way in, so ink spreads from there; after that it ripples when someone presses it.
 */
function RippleScene({ playing, ready = false }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  useEffectWhile(ripple.install, playing || ready);

  useEffect(() => {
    if (!playing || typeof PointerEvent !== "function") return;
    const button = stage.current?.querySelector<HTMLElement>('[data-slot="button"]');
    // A tap or a click starts the card too: then the press is the reader's own.
    if (!button || button.matches(":active") || button.querySelector('[data-slot="ripple-ink"]'))
      return;
    const box = button.getBoundingClientRect();
    button.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        isPrimary: true,
        button: 0,
        clientX: box.left + box.width * 0.3,
        clientY: box.top + box.height * 0.6,
      }),
    );
    button.setAttribute("data-state-pressed", "");
    const release = setTimeout(() => button.removeAttribute("data-state-pressed"), pressedFor);
    return () => {
      clearTimeout(release);
      button.removeAttribute("data-state-pressed");
    };
  }, [playing]);

  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center">
      <Button>Save changes</Button>
    </div>
  );
}

const stripes = Array.from({ length: 18 }, (_, index) => index);

/**
 * The floating playback toolbar over bright stripes, in the Glass look. Playing, the real glass
 * refraction effect runs, so in Chromium the stripes bend at the toolbar's rim.
 */
function GlassRefractionScene({ playing }: SceneProps) {
  useEffectWhile(glassRefraction.install, playing);
  return (
    <div data-look="glass" className="absolute inset-0 flex items-center justify-center">
      <div className="absolute inset-0 flex gap-2 px-1">
        {stripes.map((stripe) => (
          <span
            key={stripe}
            className={`h-full flex-1 ${stripe % 2 === 0 ? "bg-chart-1" : "bg-chart-2"}`}
          />
        ))}
      </div>
      <div className="relative">
        <PlaybackToolbar label="Playback" />
      </div>
    </div>
  );
}

/**
 * A glass card with a button in it, in the Glass look, its light resting at the top-left edge.
 * Playing, the real specular effect runs, so the light follows the pointer over the card.
 */
function SpecularScene({ playing }: SceneProps) {
  useEffectWhile(specular.install, playing);
  const [saved, setSaved] = useState(false);
  return (
    <div
      data-look="glass"
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: nightBus?.background }}
    >
      <div
        data-slot="card"
        className="flex w-44 flex-col items-start gap-3 rounded-[var(--card-radius,var(--radius-card))] border border-[color:var(--card-border-color,var(--border))] bg-[var(--card-bg,var(--surface))] p-4 backdrop-filter-[var(--card-filter,none)]"
      >
        <span className="font-semibold text-foreground text-sm">Night bus</span>
        <Toggle
          size="sm"
          variant="outline"
          pressed={saved}
          onPressedChange={setSaved}
          className="bg-surface"
        >
          {saved ? "Saved" : "Save"}
        </Toggle>
      </div>
    </div>
  );
}

/** Sends a mouse move to the page at a point, as a real pointer would. */
const moveTo = (x: number, y: number) =>
  document.dispatchEvent(
    new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType: "mouse" }),
  );

/**
 * A "Get started" button. Playing, the real magnetic effect runs and a pointer comes near from
 * the right, so the button leans to it, then leaves, so it springs back. The poster is at rest.
 */
function MagneticScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  useEffectWhile(magnetic.install, playing);
  useEffect(() => {
    const button = stage.current?.querySelector<HTMLElement>('[data-slot="button"]');
    if (!playing || !button || typeof PointerEvent !== "function") return;
    const box = button.getBoundingClientRect();
    const timers = Array.from({ length: 24 }, (_, step) =>
      setTimeout(
        () => {
          // In from 40 px to the right, over the button's edge, then away again.
          const t = step / 23;
          const gap = step < 16 ? 40 - (step / 15) * 46 : 300;
          moveTo(box.right + gap, box.top + box.height * (0.3 + 0.4 * t));
        },
        100 + step * 40,
      ),
    );
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [playing]);
  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center gap-3">
      <Button>Get started</Button>
      <Button variant="outline">Book a demo</Button>
    </div>
  );
}

/** A primary button. Playing, the real shine effect runs and the button is hovered once. */
function ShineScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  useEffectWhile(shine.install, playing);
  useEffect(() => {
    const button = stage.current?.querySelector<HTMLElement>('[data-slot="button"]');
    if (!playing || !button || typeof PointerEvent !== "function") return;
    const timer = setTimeout(
      () =>
        button.dispatchEvent(
          new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }),
        ),
      150,
    );
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center">
      <Button size="lg">Start free trial</Button>
    </div>
  );
}

/**
 * An email field with keyboard focus: its ring, and the soft accent glow round it, drawn as the
 * effect draws it, so the card shows the look without taking the page's focus. Playing, the real
 * focus glow runs, so tabbing to the "Subscribe" button under it shows the glow round that.
 */
function FocusGlowScene({ playing, ready = false }: SceneProps) {
  useEffectWhile(focusGlow.install, playing || ready);
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="flex w-52 flex-col items-start gap-2">
        <span className="font-medium text-foreground text-xs">Email</span>
        <span className="relative flex h-9 items-center rounded-[var(--radius-control)] border border-input bg-surface px-3 text-muted-foreground text-sm shadow-focus-ring">
          asha@saffron.cafe
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-[calc(var(--radius-control)+4px)] shadow-[0_0_6px_3px_color-mix(in_srgb,var(--accent)_30%,transparent)]"
          />
        </span>
        <Button size="sm" className="mt-1">
          Subscribe
        </Button>
      </div>
    </div>
  );
}

/** An "Add to cart" button. Playing, the real click burst runs and the button is pressed once. */
function ClickBurstScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  useEffectWhile(clickBurst.install, playing);
  useEffect(() => {
    const button = stage.current?.querySelector<HTMLElement>('[data-slot="button"]');
    if (!playing || !button || typeof PointerEvent !== "function") return;
    const timer = setTimeout(() => {
      const box = button.getBoundingClientRect();
      button.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          isPrimary: true,
          button: 0,
          clientX: box.left + box.width * 0.65,
          clientY: box.top + box.height * 0.5,
        }),
      );
    }, 200);
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center">
      <Button>Add to cart</Button>
    </div>
  );
}

const notes = [
  "Autumn menu proofs",
  "Tasting on Thursday",
  "Cards from the printer",
  "New cups",
  "Saffron buns",
  "More flour",
  "Photos from last week",
  "Saturday rota",
];

/**
 * A list of notes in a scroll area, its bottom edge faded and blurred. Playing, it scrolls down;
 * its button takes the list to the other end, by pointer or keyboard.
 */
function EdgeBlurScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  useEffectWhile(edgeBlur.install, true);
  const jump = () => {
    const viewport = stage.current?.querySelector<HTMLElement>(
      '[data-slot="scroll-area-viewport"]',
    );
    if (!viewport) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollTo({
      top: atEnd ? 0 : viewport.scrollHeight,
      behavior: still ? "auto" : "smooth",
    });
    setAtEnd(!atEnd);
  };
  useEffect(() => {
    const viewport = stage.current?.querySelector<HTMLElement>(
      '[data-slot="scroll-area-viewport"]',
    );
    if (!viewport) return;
    if (!playing) {
      viewport.scrollTop = 0;
      return;
    }
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
  }, [playing]);
  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center">
      <div className="w-48 overflow-hidden rounded-card border border-border bg-surface">
        <ScrollArea className="h-32" aria-label="Notes">
          <ul className="m-0 flex list-none flex-col gap-2.5 p-3">
            {notes.map((note) => (
              <li key={note} className="text-foreground text-xs">
                {note}
              </li>
            ))}
          </ul>
        </ScrollArea>
        <div className="flex justify-end border-border border-t p-1.5">
          <Button size="sm" variant="ghost" onClick={jump}>
            {atEnd ? "Back to the top" : "To the end"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The gallery scene of each component effect, by name. */
export const componentEffectScenes: Readonly<Record<string, GalleryScene>> = {
  ripple: { Scene: RippleScene, plays: onePress },
  // On a touch screen the toolbar bends for a moment; refraction itself never moves.
  "glass-refraction": { Scene: GlassRefractionScene, plays: 1600 },
  // The light follows a mouse or pen; a touch doesn't move it, so a touch screen shows the poster.
  specular: { Scene: SpecularScene, plays: 0 },
  // A pointer comes near and leaves, and the button springs back.
  magnetic: { Scene: MagneticScene, plays: 1400 },
  // One sheen across, over --duration-slower.
  shine: { Scene: ShineScene, plays: 800 },
  // Keyboard focus can't be shown by a touch; the card shows the glow still.
  "focus-glow": { Scene: FocusGlowScene, plays: 0 },
  // One press and its burst, over --duration-base.
  "click-burst": { Scene: ClickBurstScene, plays: 600 },
  // Scrolled to the end, where the bottom blur clears and the top one shows.
  "edge-blur": { Scene: EdgeBlurScene, plays: 1200 },
};
