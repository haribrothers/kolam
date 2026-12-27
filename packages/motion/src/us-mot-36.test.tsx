import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionConfig } from "./index";
import { Parallax, playOnScroll, playWithScroller, scrollerOf } from "./scroll";

// jsdom lays nothing out and has no animations: the view is 600 px tall, the layer 200, and each
// animation keeps the time it is set to.
const animations: { frames: Keyframe[]; options: Record<string, unknown>; currentTime: number }[] =
  [];
let top = 600;
beforeEach(() => {
  animations.length = 0;
  top = 600;
  Object.assign(HTMLElement.prototype, {
    animate(frames: Keyframe[], options: Record<string, unknown>) {
      const made = { frames, options, currentTime: 0, pause() {}, cancel() {} };
      animations.push(made);
      return made;
    },
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(200);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ top, height: 200 }) as DOMRect,
  );
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
    run();
    return 0;
  });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const transforms = (at = 0) => animations[at]?.frames.map(({ transform }) => transform);

describe("US-MOT-36 Parallax", () => {
  it("moves the layer at half the scroll speed", () => {
    render(<Parallax>Hills</Parallax>);
    // Over the 800 px it scrolls by, it falls 400 px behind.
    expect(transforms()).toEqual(["translate3d(0,-200px,0)", "translate3d(0,200px,0)"]);
  });

  it("takes a speed from -1 to 1", () => {
    const { rerender } = render(<Parallax speed={-1}>Hills</Parallax>);
    expect(transforms()?.[1]).toBe("translate3d(0,800px,0)");
    rerender(<Parallax speed={0}>Hills</Parallax>);
    expect(transforms(1)?.[1]).toBe("translate3d(0,400px,0)");
    rerender(<Parallax speed={1}>Hills</Parallax>);
    expect(animations).toHaveLength(2);
  });

  it("follows the scroll position where the browser has no scroll timelines", () => {
    render(<Parallax>Hills</Parallax>);
    expect(animations[0]?.currentTime).toBe(0);
    top = 200;
    fireEvent.scroll(window);
    expect(animations[0]?.currentTime).toBe(500);
  });

  it("hands the movement to the browser where it has them", () => {
    vi.stubGlobal(
      "ViewTimeline",
      class {
        constructor(readonly options: { subject: Element }) {}
      },
    );
    render(<Parallax data-testid="layer">Hills</Parallax>);
    expect(animations[0]?.options.timeline).toMatchObject({
      options: { subject: screen.getByTestId("layer") },
    });
  });

  it("reads the position itself inside a box that hides its overflow", () => {
    vi.stubGlobal("ViewTimeline", class {});
    render(
      <div style={{ overflowY: "hidden" }}>
        <Parallax>Hills</Parallax>
      </div>,
    );
    expect(animations[0]?.options.timeline).toBeUndefined();
  });

  it("changes nothing but transform", () => {
    render(<Parallax>Hills</Parallax>);
    expect(new Set(animations[0]?.frames.flatMap(Object.keys))).toEqual(new Set(["transform"]));
  });

  it("rests with reduced motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <Parallax>Hills</Parallax>
      </MotionConfig>,
    );
    render(
      <div data-reduced-motion="always">
        <Parallax>Hills</Parallax>
      </div>,
    );
    expect(animations).toHaveLength(0);
  });

  it("rests on a small touch screen", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("coarse"),
      addEventListener() {},
      removeEventListener() {},
    }));
    render(<Parallax>Hills</Parallax>);
    expect(animations).toHaveLength(0);
  });
});

describe("US-MOT-36 scroll movements", () => {
  it("finds the box that scrolls an element, or the page", () => {
    render(
      <div data-testid="box" style={{ overflowY: "auto" }}>
        <p>In a box</p>
      </div>,
    );
    expect(scrollerOf(screen.getByText("In a box"))).toBe(screen.getByTestId("box"));
    expect(scrollerOf(screen.getByTestId("box"))).toBe(document.documentElement);
  });

  it("works out where a line of the track passes a line of the view", () => {
    render(<p>Track</p>);
    const seen: number[] = [];
    const stop = playOnScroll(screen.getByText("Track"), ({ at }) => {
      seen.push(at(0, 600), at(100, 300), at(200, 0), at(-900, 0));
      return [];
    });
    expect(seen).toEqual([0, 0.5, 1, 0]);
    expect(screen.getByText("Track").style.getPropertyValue("--scroll-view")).toBe("600px");
    act(stop);
    expect(screen.getByText("Track").style.getPropertyValue("--scroll-view")).toBe("");
  });

  it("follows how far a box has scrolled", () => {
    render(
      <div data-testid="box">
        <p>Bar</p>
      </div>,
    );
    const box = screen.getByTestId("box");
    vi.spyOn(box, "scrollHeight", "get").mockReturnValue(1600);
    const stop = playWithScroller(box, screen.getByText("Bar"), [{ opacity: 0 }, { opacity: 1 }]);
    box.scrollTop = 250;
    fireEvent.scroll(box);
    expect(animations[0]?.currentTime).toBe(250);
    stop();
  });
});
