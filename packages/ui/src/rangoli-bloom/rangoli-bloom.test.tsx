import { MotionConfig } from "@kolamui/motion";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import { RangoliBloom, type RangoliBloomHandle } from ".";
import { rangoliPetals } from "./rangoli-bloom";

interface Played {
  element: Element;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  cancel: () => void;
}
let played: Played[] = [];

beforeEach(() => {
  played = [];
  const animate = function (
    this: Element,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ) {
    const animation = { element: this, keyframes, options, cancel: vi.fn() };
    played.push(animation);
    return animation as unknown as Animation;
  };
  Object.defineProperty(Element.prototype, "animate", { value: animate, configurable: true });
  Object.defineProperty(Element.prototype, "getAnimations", {
    value(this: Element) {
      return played.filter((one) => this.contains(one.element)) as unknown as Animation[];
    },
    configurable: true,
  });
});
afterEach(() => {
  // biome-ignore lint/performance/noDelete: jsdom has no Web Animations, so the stub goes again.
  delete (Element.prototype as { animate?: unknown }).animate;
  // biome-ignore lint/performance/noDelete: as above.
  delete (Element.prototype as { getAnimations?: unknown }).getAnimations;
  vi.unstubAllGlobals();
});

const art = () => document.querySelector("[data-slot=rangoli-bloom] svg") as SVGSVGElement;
const petals = () => [...document.querySelectorAll<SVGGElement>("[data-petal]")];

function placed(root: HTMLElement) {
  root.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
}

describe("US-MOT-10 RangoliBloom", () => {
  it("draws three rings of eight petals by default, in the accent and the chart colours", () => {
    render(<RangoliBloom />);
    expect(petals()).toHaveLength(24);
    const fills = petals().map((petal) => petal.querySelector("path")?.getAttribute("fill") ?? "");
    for (const token of ["accent", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) {
      expect(fills.some((fill) => fill.includes(`--${token}`))).toBe(true);
    }
    const rings = new Set(petals().map((petal) => petal.dataset.ring));
    expect([...rings]).toEqual(["0", "1", "2"]);
  });

  it("is hidden until it blooms, and from assistive tech always", () => {
    render(<RangoliBloom />);
    expect(art()).not.toHaveAttribute("data-open");
    expect(art().closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("opens the rings from the inside out, each --stagger after the last, within --duration-trace", () => {
    const bloom = createRef<RangoliBloomHandle>();
    render(<RangoliBloom ref={bloom} />);
    placed(bloom.current as HTMLElement);
    bloom.current?.bloom({ x: 100, y: 80 });
    expect(art()).toHaveAttribute("data-open");
    const moves = played.filter(
      (one) => one.element.hasAttribute("data-petal") && one.keyframes[0]?.transform,
    );
    expect(moves).toHaveLength(24);
    const delays = (ring: string) =>
      moves
        .filter((one) => (one.element as SVGGElement).dataset.ring === ring)
        .map((one) => one.options.delay);
    expect(new Set(delays("0"))).toEqual(new Set([0]));
    expect(new Set(delays("1"))).toEqual(new Set([40]));
    expect(new Set(delays("2"))).toEqual(new Set([80]));
    for (const one of moves) {
      expect(Number(one.options.delay) + Number(one.options.duration)).toBeLessThanOrEqual(1200);
      // Outward from the point: from close in and small to its own place at full size.
      expect(String(one.keyframes[0]?.transform)).toContain("scale(0.12)");
      expect(String(one.keyframes[1]?.transform)).toContain("scale(1)");
      // On a spring, played once, and it stays on its final frame.
      expect(String(one.options.easing)).toMatch(/^linear\(/);
      expect(one.options.iterations ?? 1).toBe(1);
    }
    // The drawing is centred on the point.
    const size = Number(art().getAttribute("width"));
    expect(art().style.left).toBe(`${100 - size / 2}px`);
    expect(art().style.top).toBe(`${80 - size / 2}px`);
  });

  it("opens round the centre of the button that calls it, from Enter or Space as from a click", () => {
    const bloom = createRef<RangoliBloomHandle>();
    render(
      <RangoliBloom ref={bloom}>
        <Button onClick={(event) => bloom.current?.bloom(event)}>Publish</Button>
      </RangoliBloom>,
    );
    placed(bloom.current as HTMLElement);
    const button = screen.getByRole("button");
    button.getBoundingClientRect = () => new DOMRect(150, 120, 100, 40);
    // A keyboard press arrives as a click with no pointer position.
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    const size = Number(art().getAttribute("width"));
    expect(art().style.left).toBe(`${200 - size / 2}px`);
    expect(art().style.top).toBe(`${140 - size / 2}px`);
  });

  it("opens from the centre of its box with no point, and restarts from a new point", () => {
    const bloom = createRef<RangoliBloomHandle>();
    render(<RangoliBloom ref={bloom} />);
    placed(bloom.current as HTMLElement);
    bloom.current?.bloom();
    const size = Number(art().getAttribute("width"));
    expect(art().style.left).toBe(`${200 - size / 2}px`);
    const first = [...played];
    bloom.current?.bloom({ x: 20, y: 30 });
    for (const one of first) expect(one.cancel).toHaveBeenCalled();
    expect(art().style.left).toBe(`${20 - size / 2}px`);
  });

  it("clears on reset()", () => {
    const bloom = createRef<RangoliBloomHandle>();
    render(<RangoliBloom ref={bloom} />);
    bloom.current?.bloom();
    bloom.current?.reset();
    expect(art()).not.toHaveAttribute("data-open");
  });

  it("shows the finished rangoli at once with reduced motion", () => {
    const bloom = createRef<RangoliBloomHandle>();
    render(
      <MotionConfig reducedMotion="always">
        <RangoliBloom ref={bloom} />
      </MotionConfig>,
    );
    bloom.current?.bloom();
    expect(art()).toHaveAttribute("data-open");
    expect(played).toHaveLength(0);
  });

  it("takes 1 to 4 rings and 6 to 12 petals, and colours of its own", () => {
    render(<RangoliBloom rings={9} petals={2} colors={["#c2410c", "chart-2"]} />);
    expect(petals()).toHaveLength(4 * 6);
    const fill = petals()[0]?.querySelector("path")?.getAttribute("fill");
    expect(fill).toContain("#c2410c");
    const drawn = rangoliPetals(1, 6, 84, ["red"]);
    expect(drawn).toHaveLength(6);
  });

  it("draws behind what it wraps, so the petals frame a button and never cross its text", () => {
    render(
      <RangoliBloom>
        <Button>Publish theme</Button>
      </RangoliBloom>,
    );
    const root = document.querySelector('[data-slot="rangoli-bloom"]') as HTMLElement;
    const layer = root.querySelector("svg")?.parentElement as HTMLElement;
    // The root is its own stacking layer, and the drawing sits at its back.
    expect(root.className).toMatch(/\bisolate\b/);
    expect(layer.className).toMatch(/(^|\s)-z-10(\s|$)/);
    expect(layer).toHaveAttribute("aria-hidden", "true");
    // The drawing comes after the button in the page, yet the button stays in front of it.
    expect(root.firstElementChild).toBe(screen.getByRole("button", { name: "Publish theme" }));
  });
});

