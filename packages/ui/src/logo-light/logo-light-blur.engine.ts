// The logo stays sharp but for a soft circle under the pointer, which goes out of focus in two
// steps, more in its middle than at its rim.
import type { LightStyle } from "./logo-light.engine";

const maskOf = (element: HTMLElement, mask: string) => {
  element.style.maskImage = mask;
  element.style.setProperty("-webkit-mask-image", mask);
};

/** The px of room the soft copies have round them, from their classes. */
const meltedRoom = 40;
/** Seconds the whole logo takes to come into focus. */
const focusSeconds = 1.1;

export const createBlur = (logo: HTMLElement, melted: readonly HTMLElement[]): LightStyle => {
  const layers = [
    // Where each layer is whole and where it has gone, as shares of the circle, and how blurred.
    { from: 0.72, to: 1, px: 3.5 },
    { from: 0.42, to: 0.72, px: 10 },
  ];
  return {
    frame(light) {
      const { look, x, y, open } = light;
      const circle = (room: number) =>
        `circle ${(look.radius * (0.35 + 0.65 * open)).toFixed(1)}px at ${(x + room).toFixed(1)}px ${(y + room).toFixed(1)}px`;
      const at = Math.min(1, light.intro / focusSeconds);
      if (light.intro >= 0 && at >= 1) light.intro = -1;
      const coming = light.intro >= 0;
      if (coming) {
        const left = (1 - at) ** 2;
        logo.style.filter = `blur(${(16 * left).toFixed(2)}px)`;
        logo.style.opacity = String(Math.min(1, at * 1.6));
      } else {
        logo.style.filter = "";
        logo.style.opacity = "";
      }
      // One of the copies is always whole at every point, so the logo never thins between them.
      const strength = open * Math.min(1, look.strength * 2);
      const kept = `color-mix(in srgb, black ${((1 - strength) * 100).toFixed(1)}%, transparent)`;
      maskOf(logo, strength > 0 ? `radial-gradient(${circle(0)}, ${kept} 46%, black 72%)` : "");
      melted.forEach((layer, i) => {
        const { from, to, px } = layers[i] ?? { from: 0, to: 1, px: 8 };
        layer.style.opacity = strength > 0 ? String(strength) : "0";
        layer.style.filter = `blur(${(px * look.strength).toFixed(1)}px)`;
        const window_ = layer.parentElement;
        const inner = i === 0 ? "transparent 12%, black 42%," : "";
        if (window_)
          maskOf(
            window_,
            `radial-gradient(${circle(meltedRoom)}, ${inner} black ${from * 100}%, transparent ${to * 100}%)`,
          );
      });
      return coming;
    },
    release() {
      maskOf(logo, "");
      logo.style.filter = "";
      logo.style.opacity = "";
    },
  };
};
