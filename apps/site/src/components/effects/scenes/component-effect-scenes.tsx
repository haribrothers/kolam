"use client";

import { Button } from "@internal/ui/components/button";
import { Toggle } from "@internal/ui/components/toggle";
import { glassRefraction } from "@internal/ui/effects/glass-refraction";
import { ripple } from "@internal/ui/effects/ripple";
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

/** The gallery scene of each component effect, by name. */
export const componentEffectScenes: Readonly<Record<string, GalleryScene>> = {
  ripple: { Scene: RippleScene, plays: onePress },
  // On a touch screen the toolbar bends for a moment; refraction itself never moves.
  "glass-refraction": { Scene: GlassRefractionScene, plays: 1600 },
  // The light follows a mouse or pen; a touch doesn't move it, so a touch screen shows the poster.
  specular: { Scene: SpecularScene, plays: 0 },
};
