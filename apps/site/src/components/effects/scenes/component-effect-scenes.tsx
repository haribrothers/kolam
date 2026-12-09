"use client";

import { Button } from "@internal/ui/components/button";
import { ripple } from "@internal/ui/effects/ripple";
import { useEffect, useRef } from "react";
import type { GalleryScene, SceneProps } from "./scenes";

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

/** A frosted pill over bright stripes: what liquid glass will bend. Still: it isn't out yet. */
function LiquidGlassScene() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="absolute inset-0 flex gap-2 px-1">
        {stripes.map((stripe) => (
          <span
            key={stripe}
            className={`h-full flex-1 ${stripe % 2 === 0 ? "bg-chart-1" : "bg-chart-2"}`}
          />
        ))}
      </div>
      <span className="relative h-10 w-24 rounded-full border border-surface/60 bg-surface/40 shadow-overlay backdrop-blur-sm" />
    </div>
  );
}

/** A glass card with a soft light at its top corner: where specular's light will rest. */
function SpecularScene() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <span className="h-18 w-32 rounded-card border border-border bg-[radial-gradient(circle_at_25%_15%,var(--color-surface),transparent_70%)] bg-accent-subtle" />
    </div>
  );
}

/** The gallery scene of each component effect, by name; the ones to come only have a still. */
export const componentEffectScenes: Readonly<Record<string, GalleryScene>> = {
  ripple: { Scene: RippleScene, plays: pressEvery },
  "liquid-glass": { Scene: LiquidGlassScene, plays: 0 },
  specular: { Scene: SpecularScene, plays: 0 },
};
