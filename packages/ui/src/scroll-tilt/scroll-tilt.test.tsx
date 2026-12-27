import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeScroll } from "../../test/scroll";
import { ScrollTilt, type ScrollTiltProps } from ".";
import { scrollTiltPresets } from "./presets";

// A 300 px panel in a 600 px view: its middle is in the middle of the view half way through.
let scroll: ReturnType<typeof fakeScroll>;
beforeEach(() => {
  scroll = fakeScroll({ view: 600, track: 300 });
});
afterEach(() => {
  scroll.reset();
  observeScreen.reset();
});

const show = (props: Partial<ScrollTiltProps> = {}) =>
  render(
    <ScrollTilt {...props}>
      <p>This week's stays</p>
    </ScrollTilt>,
  );
const frames = () => scroll.playing()[0]?.frames ?? [];
const upright = /rotateX\(0deg\).*scale\(1\)/;

describe("US-MOT-36 ScrollTilt", () => {
  it("leans back 20° as it comes in, and is upright in the middle of the view", () => {
    show();
    expect(frames()[0]?.transform).toMatch(
      /^perspective\(var\(--tilt-far\)\) translateZ\(-[\d.]+px\) rotateX\(20deg\)/,
    );
    expect(frames()[2]?.offset).toBeCloseTo(0.5);
    expect(frames()[2]?.transform).toMatch(upright);
  });

  it("stays upright after that, unless it is to lean as it leaves", () => {
    const { unmount } = show();
    expect(frames()[3]?.transform).toMatch(upright);
    unmount();
    show({ leave: true });
    expect(frames()[3]?.transform).toContain("rotateX(-20deg)");
  });

  it("leans as far as asked, turned, smaller and faded when asked", () => {
    show({ angle: 32, turn: -24, scale: 0.8, fade: 0.6 });
    expect(frames()[0]?.transform).toContain("rotateX(32deg) rotateY(calc(-24deg");
    expect(frames()[0]?.transform).toContain("scale(0.8)");
    expect(frames()[0]?.opacity).toBeCloseTo(0.4);
    expect(frames()[2]?.opacity).toBe(1);
  });

  it("changes only transform and opacity", () => {
    show();
    expect(new Set(frames().flatMap(Object.keys))).toEqual(
      new Set(["offset", "transform", "opacity"]),
    );
  });

  it("is upright under reduced motion", () => {
    systemReduces(true);
    const { container } = show();
    expect(scroll.playing()).toHaveLength(0);
    expect(container.innerHTML).not.toContain("rotateX");
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(scrollTiltPresets).map((preset) => {
      const { unmount } = show({ preset: preset as ScrollTiltProps["preset"] });
      const played = JSON.stringify(frames());
      unmount();
      return played;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
