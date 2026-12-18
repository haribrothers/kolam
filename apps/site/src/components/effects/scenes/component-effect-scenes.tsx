"use client";

import { Button } from "@internal/ui/components/button";
import { glassRefraction } from "@internal/ui/effects/glass-refraction";
import { ripple } from "@internal/ui/effects/ripple";
import { specular } from "@internal/ui/effects/specular";
import { useEffect, useRef } from "react";
import { glassBackdrops } from "@/components/docs/glass-backdrops";
import type { GalleryScene, SceneProps } from "./scenes";

const nightBus = glassBackdrops.find((backdrop) => backdrop.id === "night-bus");

/** How long one press of the ripple scene takes, in ms: the ink's 520 ms and a pause. */
const pressEvery = 1400;
/** How long the button holds its pressed look after a press, in ms. */
const pressedFor = 160;

/**
 * A "Save changes" button, still at rest. Playing, the real effect runs and the button is pressed
 * a third of the way in, again and again, so ink spreads from there.
 */
function RippleScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing || typeof PointerEvent !== "function") return;
    const stop = ripple.install();
    let release: ReturnType<typeof setTimeout> | undefined;
    const press = () => {
      const button = stage.current?.querySelector<HTMLElement>('[data-slot="button"]');
      if (!button) return;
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
      release = setTimeout(() => button.removeAttribute("data-state-pressed"), pressedFor);
    };
    press();
    const loop = setInterval(press, pressEvery);
    return () => {
      clearInterval(loop);
      clearTimeout(release);
      stage.current?.querySelector('[data-slot="button"]')?.removeAttribute("data-state-pressed");
      stop();
    };
  }, [playing]);

  return (
    <div ref={stage} className="absolute inset-0 flex items-center justify-center">
      {/* A span, not a button: the whole card is the link. */}
      <Button render={<span />}>Save changes</Button>
    </div>
  );
}

const stripes = Array.from({ length: 18 }, (_, index) => index);

/** Runs a component effect while the scene plays, as ThemeProvider would. */
function useEffectWhilePlaying(install: () => () => void, playing: boolean) {
  useEffect(() => (playing ? install() : undefined), [install, playing]);
}

/**
 * A frosted pill over bright stripes, in the Glass look. Playing, the real glass refraction effect
 * runs, so in Chromium the stripes bend at the pill's rim.
 */
function GlassRefractionScene({ playing }: SceneProps) {
  useEffectWhilePlaying(glassRefraction.install, playing);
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
      <span
        data-float=""
        className="relative h-12 w-32 rounded-full border border-[color:var(--float-border-color,var(--border))] bg-[var(--float-bg,var(--popover))] shadow-overlay backdrop-filter-[var(--float-filter,none)]"
      />
    </div>
  );
}

/**
 * A glass card in the Glass look with its light resting at the top-left edge. Playing, the real
 * specular effect runs, so the light follows the pointer over the card.
 */
function SpecularScene({ playing }: SceneProps) {
  useEffectWhilePlaying(specular.install, playing);
  return (
    <div
      data-look="glass"
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: nightBus?.background }}
    >
      <span
        data-slot="card"
        className="h-20 w-36 rounded-[var(--card-radius,var(--radius-card))] border border-[color:var(--card-border-color,var(--border))] bg-[var(--card-bg,var(--surface))] backdrop-filter-[var(--card-filter,none)]"
      />
    </div>
  );
}

/** The gallery scene of each component effect, by name. */
export const componentEffectScenes: Readonly<Record<string, GalleryScene>> = {
  ripple: { Scene: RippleScene, plays: pressEvery },
  // On a touch screen the pill bends for a moment; refraction itself never moves.
  "glass-refraction": { Scene: GlassRefractionScene, plays: 1600 },
  // The light follows a mouse or pen; a touch doesn't move it, so a touch screen shows the poster.
  specular: { Scene: SpecularScene, plays: 0 },
};
