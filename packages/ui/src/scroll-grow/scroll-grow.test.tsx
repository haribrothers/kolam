import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeScroll } from "../../test/scroll";
import { ScrollGrow, type ScrollGrowProps } from ".";
import { scrollGrowPresets } from "./presets";

// The view is 600 px tall and the frame 1000 px wide at its full width; the track is 2.55 views.
let scroll: ReturnType<typeof fakeScroll>;
beforeEach(() => {
  scroll = fakeScroll({ view: 600, track: 1530, width: 1000 });
});
afterEach(() => {
  scroll.reset();
  observeScreen.reset();
});

const show = (props: Partial<ScrollGrowProps> = {}) =>
  render(
    <ScrollGrow {...props}>
      <img src="/cabin.webp" alt="A cabin" />
    </ScrollGrow>,
  );
const ends = (at: number) => {
  const frames = scroll.playing()[at]?.frames ?? [];
  return [frames[0]?.transform, frames.at(-1)?.transform];
};

describe("US-MOT-36 ScrollGrow", () => {
  it("grows its frame from 42% to the full width", () => {
    show();
    expect(ends(0)).toEqual(["scale(0.42)", "scale(1)"]);
  });

  it("pins while it grows, then holds for a moment", () => {
    const { container } = show();
    const track = container.querySelector<HTMLElement>("[data-slot] > div");
    expect(track?.style.getPropertyValue("--grow-length")).toBe("2.55");
    expect(track?.firstElementChild?.className).toContain("sticky");
    const offsets = scroll.playing()[0]?.frames.map(({ offset }) => Number(offset)) ?? [];
    // It grows over 1.2 views from the moment it pins; the track goes on for 0.35 of a view.
    expect(offsets[1]).toBeCloseTo(600 / 2130);
    expect(offsets[2]).toBeCloseTo(1320 / 2130);
  });

  it("zooms its picture out from 1.35 to 1 without stretching it", () => {
    show();
    expect(ends(1)).toEqual(["scale(1.35)", "scale(1)"]);
  });

  it("draws 24 px corners at first and none at the full width", () => {
    const { container } = show();
    const corner = container.querySelector<HTMLElement>("[data-corner]");
    // Drawn at the frame's full size, so 57 px is 24 px at 42%.
    expect(Number.parseFloat(corner?.style.width ?? "")).toBeCloseTo(24 / 0.42 + 1, 3);
    expect([2, 3, 4, 5].map(ends)).toEqual(Array(4).fill(["scale(1.0000)", "scale(0.0000)"]));
  });

  it("ends with the corners asked for", () => {
    show({ endRadius: 40, startRadius: 0 });
    expect(ends(2)).toEqual(["scale(0.0000)", "scale(1.0000)"]);
  });

  it("changes only transform and opacity", () => {
    show({ title: "Past the last road" });
    const changed = scroll.playing().flatMap(({ frames }) => frames.flatMap(Object.keys));
    expect(new Set(changed)).toEqual(new Set(["offset", "transform", "opacity"]));
  });

  it("parts a title to the sides, or fades it where it is", () => {
    const { unmount } = show({ title: "Past the last road" });
    const part = (at: number) => String(scroll.playing()[at]?.frames.at(-1)?.transform);
    expect(part(7)).toBe("translateX(-174.0px)");
    expect(part(8)).toBe("translateX(174.0px)");
    expect(scroll.playing()[7]?.frames.at(-1)?.opacity).toBe(0);
    unmount();
    show({ title: "Past the last road", titleMotion: "fade" });
    expect(scroll.playing()).toHaveLength(8);
    expect(part(7)).toBe("translateX(0.0px)");
  });

  it("reads the title as one line, dark enough under it for any picture", () => {
    const { container } = show({ title: "Past the last road" });
    expect(screen.getByText(/^Past/).closest("p")).toHaveTextContent("Past the last road");
    const dark = [...container.querySelectorAll<HTMLElement>("[class*=bg-media-ground]")].map(
      (one) => Number(one.style.opacity),
    );
    expect(1 - (1 - (dark[0] ?? 0)) * (1 - (dark[1] ?? 0))).toBeCloseTo(0.6);
  });

  it("has no scrim without a title", () => {
    const { container } = show();
    expect(container.querySelector("[class*=bg-media-ground]")).toBeNull();
  });

  it("is at its full width under reduced motion, with nothing pinned", () => {
    systemReduces(true);
    const { container } = show({ title: "Past the last road" });
    expect(scroll.playing()).toHaveLength(0);
    expect(container.innerHTML).not.toContain("sticky");
    expect(container.innerHTML).not.toContain("transform:scale");
    expect(screen.getByText(/^Past/)).toBeVisible();
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(scrollGrowPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as ScrollGrowProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ title: "Past the last road" });
    expect((await axe(container)).violations).toEqual([]);
  });
});
