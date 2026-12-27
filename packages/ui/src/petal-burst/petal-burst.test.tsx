import { MotionConfig } from "@kolamui/motion";
import { render } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PetalBurst, type PetalBurstHandle } from ".";
import { petalFlight } from "./petal-burst";

interface Played {
  element: HTMLElement;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  finish: () => void;
}
let played: Played[] = [];

beforeEach(() => {
  played = [];
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value(this: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      const listeners: (() => void)[] = [];
      const one = {
        element: this,
        keyframes,
        options,
        addEventListener: (_: string, listener: () => void) => listeners.push(listener),
        finish: () => {
          for (const listener of listeners) listener();
        },
      };
      played.push(one);
      return one;
    },
  });
});
afterEach(() => {
  // biome-ignore lint/performance/noDelete: jsdom has no Web Animations, so the stub goes again.
  delete (Element.prototype as { animate?: unknown }).animate;
});

const petals = () => [...document.querySelectorAll<HTMLElement>("[data-petal]")];

describe("US-MOT-40 PetalBurst", () => {
  it("bursts 24 petals in the chart colours and the accent from the given point, once", () => {
    const burst = createRef<PetalBurstHandle>();
    render(<PetalBurst ref={burst} />);
    (burst.current as HTMLElement).getBoundingClientRect = () => new DOMRect(10, 20, 300, 200);
    burst.current?.burst({ x: 110, y: 70 });
    expect(petals()).toHaveLength(24);
    const colours = new Set(petals().map((petal) => petal.style.background));
    for (const token of ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "accent"]) {
      expect([...colours].some((colour) => colour.includes(`--${token}`))).toBe(true);
    }
    // From the point, 100 px across and 50 down the box.
    expect(petals()[0]?.style.left).toBe("96.5px");
    expect(petals()[0]?.style.top).toBe("44.5px");
    for (const one of played) expect(one.options.iterations ?? 1).toBe(1);
  });

  it("has every petal fall away within 1.2 s, and removes it after", () => {
    const burst = createRef<PetalBurstHandle>();
    render(<PetalBurst ref={burst} count={8} />);
    burst.current?.burst();
    for (const one of played) {
      expect(Number(one.options.duration)).toBeLessThanOrEqual(1200);
      const last = one.keyframes.at(-1);
      expect(last?.opacity).toBe(0);
      // It ends lower than it started: it fell.
      const y = Number(/translate\([^,]+, (-?[\d.]+)px\)/.exec(String(last?.transform))?.[1]);
      expect(y).toBeGreaterThan(0);
    }
    for (const one of played) one.finish();
    expect(petals()).toHaveLength(0);
  });

  it("takes 8 to 48 petals", () => {
    const burst = createRef<PetalBurstHandle>();
    render(<PetalBurst ref={burst} count={90} />);
    burst.current?.burst();
    expect(petals()).toHaveLength(48);
  });

  it("is hidden from assistive tech", () => {
    const { container } = render(<PetalBurst />);
    expect(container.querySelector("[aria-hidden=true]")).not.toBeNull();
  });

  it("moves nothing with reduced motion", () => {
    const burst = createRef<PetalBurstHandle>();
    render(
      <MotionConfig reducedMotion="always">
        <PetalBurst ref={burst} />
      </MotionConfig>,
    );
    burst.current?.burst();
    expect(petals()).toHaveLength(0);
    expect(played).toHaveLength(0);
  });

  it("flies out, then falls, fluttering as it goes", () => {
    const frames = petalFlight({ angle: 0, speed: 1, spin: 0, flutter: 1 }, 100);
    const ys = frames.map((frame) => Number(/, (-?[\d.]+)px\)/.exec(String(frame.transform))?.[1]));
    expect(Math.min(...ys)).toBeLessThan(-40);
    expect(ys.at(-1)).toBeGreaterThan(ys[4] ?? 0);
  });
});
