import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeCanvas, handFrames } from "../../test/fake-pen";
import { LogoLight, type LogoLightProps } from ".";
import { edgesOf, onEdge } from "./logo-light-shape.engine";

let frames: ReturnType<typeof handFrames>;
let calls: ReturnType<typeof fakeCanvas>;
let animated: { element: Element; keyframes: Keyframe[] }[];

const mark = (
  <svg viewBox="0 0 40 20" aria-hidden="true">
    <path d="M2 2H38V18H2Z" />
    <circle cx="20" cy="10" r="4" />
  </svg>
);

/** jsdom has no layout, animations or paths: the logo is 200 px by 100 px. */
beforeEach(() => {
  systemReduces(false);
  frames = handFrames();
  calls = fakeCanvas();
  animated = [];
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
  vi.stubGlobal(
    "Path2D",
    class {
      lineTo() {}
      moveTo() {}
      closePath() {}
      addPath() {}
    },
  );
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: () => Promise.resolve(),
  });
  Object.defineProperty(Element.prototype, "animate", {
    configurable: true,
    value(this: Element, keyframes: Keyframe[]) {
      animated.push({ element: this, keyframes });
      return { cancel() {}, pause() {}, play() {}, finished: new Promise(() => {}) };
    },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
  Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
  Reflect.deleteProperty(Element.prototype, "animate");
});

const logo = () => screen.getByRole("img");
const plain = () => logo().querySelector('[data-part="logo"]') as HTMLElement;
const part = (name: string) => logo().querySelector(`[data-part="${name}"]`) as HTMLElement;
const show = async (props: Partial<LogoLightProps> = {}) => {
  const page = render(<LogoLight svg={mark} label="Banyan House" {...props} />);
  act(() => observeScreen.show(logo()));
  await waitFor(() => expect(logo()).toHaveAttribute("data-drawn"));
  // It is marked as drawn a moment before its clock starts, and the pointer moves nothing till then.
  await waitFor(() => expect(frames.waiting()).toBeGreaterThan(0));
  return page;
};
const drew = (...names: string[]) => calls.filter(({ name }) => names.includes(name)).length;

describe("US-MOT-52 LogoLight", () => {
  it("draws every path of the logo on when it comes into view, then fills it in", async () => {
    render(<LogoLight svg={mark} label="Banyan House" />);
    // It waits out of sight for its turn.
    await waitFor(() => expect(plain()).toHaveClass("opacity-0"));
    expect(animated).toEqual([]);
    act(() => observeScreen.show(logo()));
    await waitFor(() => expect(animated.length).toBeGreaterThan(0));
    const dashes = animated.filter(({ keyframes }) => keyframes[0]?.strokeDashoffset);
    expect(new Set(dashes.map(({ element }) => element.localName))).toEqual(
      new Set(["path", "circle"]),
    );
    expect(dashes[0]?.keyframes.at(-1)?.strokeDashoffset).toBe("0");
    const fill = animated.find(({ element }) => element === plain());
    expect(fill?.keyframes.at(-1)).toEqual({ opacity: 1 });
    expect(plain()).not.toHaveClass("opacity-0");
  });

  it("shows the finished logo at once with intro off", async () => {
    await show({ intro: false });
    expect(plain()).not.toHaveClass("opacity-0");
    expect(animated).toEqual([]);
  });

  it("has a name with a logo and with words", async () => {
    const { rerender } = await show();
    expect(logo()).toHaveAccessibleName("Banyan House");
    expect((await axe(logo())).violations).toEqual([]);
    rerender(<LogoLight text="Shoreline" />);
    expect(logo()).toHaveAccessibleName("Shoreline");
    expect((await axe(logo())).violations).toEqual([]);
  });

  it("draws words the same way: their outlines, then the words", async () => {
    await show({ svg: undefined, label: undefined, text: "Shoreline" });
    await waitFor(() => expect(animated.length).toBeGreaterThan(0));
    const lines = part("lines").querySelector("text");
    expect(lines).toHaveTextContent("Shoreline");
    expect(animated.some(({ element }) => element === lines)).toBe(true);
    expect(plain()).toHaveTextContent("Shoreline");
  });

  it("lights the lines round the pointer and lets them go out", async () => {
    await show({ intro: false });
    fireEvent.pointerMove(logo(), { clientX: 40, clientY: 30 });
    act(() => void frames.run(1));
    expect(Number(part("lines").style.opacity)).toBe(1);
    expect(frames.waiting()).toBe(0);
    fireEvent.pointerLeave(logo());
    act(() => void frames.run(2));
    expect(part("lines").style.opacity).toBe("0");
    expect(frames.waiting()).toBe(0);
  });

  it("lights as a neon tube that opens under the pointer, and rests when that does", async () => {
    await show({ style: "glow", intro: false });
    act(() => void frames.run(1));
    expect(frames.waiting()).toBe(0);
    // The tube stands in for the plain logo.
    expect(plain()).toHaveClass("opacity-0");
    const atRest = drew("createRadialGradient");
    fireEvent.pointerMove(logo(), { clientX: 40, clientY: 30 });
    act(() => void frames.run(2));
    expect(drew("createRadialGradient")).toBeGreaterThan(atRest);
    expect(frames.waiting()).toBe(0);
  });

  it("runs a current round the edge only while it is seen", async () => {
    await show({ style: "spark", intro: false });
    act(() => void frames.run(0.2));
    expect(drew("stroke")).toBeGreaterThan(50);
    expect(frames.waiting()).toBe(1);
    act(() => observeScreen.hide(logo()));
    expect(frames.waiting()).toBe(0);
    act(() => observeScreen.show(logo()));
    expect(frames.waiting()).toBe(1);
    act(() => observeScreen.hideTab());
    expect(frames.waiting()).toBe(0);
    act(() => observeScreen.showTab());
  });

  it("keeps the logo sharp but for a soft circle that melts under the pointer", async () => {
    await show({ style: "blur", intro: false });
    expect(plain().style.maskImage).toBe("");
    fireEvent.pointerMove(logo(), { clientX: 40, clientY: 30 });
    act(() => void frames.run(2));
    const melted = [...logo().querySelectorAll<HTMLElement>('[data-part="melted"]')];
    expect(melted.map(({ style }) => style.opacity)).toEqual(["1", "1"]);
    expect(melted[1]?.style.filter).toBe("blur(10px)");
    fireEvent.pointerLeave(logo());
    act(() => void frames.run(3));
    expect(melted.map(({ style }) => style.opacity)).toEqual(["0", "0"]);
  });

  it.each(["liquid", "jelly"] as const)("draws %s as trace without WebGL2", async (style) => {
    render(<LogoLight svg={mark} style={style} />);
    act(() => observeScreen.show(logo()));
    await waitFor(() => expect(logo()).toHaveAttribute("data-logo-style", "trace"));
    expect(logo()).toHaveAttribute("data-fallback");
    await waitFor(() => expect(animated.length).toBeGreaterThan(0));
  });

  it.each(["trace", "glow", "spark", "liquid", "jelly", "blur"] as const)(
    "shows the finished logo in %s with reduced motion",
    (style) => {
      systemReduces(true);
      render(<LogoLight svg={mark} style={style} />);
      act(() => observeScreen.show(logo()));
      expect(logo().children).toHaveLength(1);
      expect(plain()).not.toHaveClass("opacity-0");
      expect(logo()).toHaveAttribute("data-still");
      expect(animated).toEqual([]);
    },
  );

  it("shows the finished logo with a coarse pointer", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<LogoLight svg={mark} style="jelly" />);
    act(() => observeScreen.show(logo()));
    expect(logo().children).toHaveLength(1);
    expect(plain()).not.toHaveClass("opacity-0");
  });

  it("finds the closed line round a shape, holes too", () => {
    // A 40 px square with a 20 px hole in its middle.
    const data = new Uint8ClampedArray(60 * 60 * 4);
    for (let y = 0; y < 60; y++)
      for (let x = 0; x < 60; x++) {
        const far = Math.max(Math.abs(x - 29.5), Math.abs(y - 29.5));
        if (far < 20 && far > 10) data[(y * 60 + x) * 4 + 3] = 255;
      }
    const picture = {
      width: 60,
      height: 60,
      getContext: () => ({ getImageData: () => ({ data }) }),
    } as unknown as HTMLCanvasElement;
    const edges = edgesOf({ picture, width: 60, height: 60, ratio: 1 });
    expect(edges).toHaveLength(2);
    expect(edges[0]?.length).toBeGreaterThan(150);
    expect(edges[0]?.length).toBeLessThan(162);
    expect(edges[1]?.length).toBeGreaterThan(70);
    // Out of the shape is away from the middle on its outside, and to the middle in the hole.
    const side = (at: number) => {
      const spot = onEdge(edges[at] as (typeof edges)[number], 12);
      return (spot.x - 30) * spot.nx + (spot.y - 30) * spot.ny;
    };
    expect(side(0)).toBeGreaterThan(0);
    expect(side(1)).toBeLessThan(0);
  });
});
