import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeScroll } from "../../test/scroll";
import { HorizontalScroll, type HorizontalScrollProps } from ".";
import { horizontalScrollPresets } from "./presets";

// The view, the stage and every panel are 1000 px wide; the view is 600 px tall. With gaps of
// 24 px, four panels leave 4 × 1024 + 24 - 1000 = 3120 px to move.
let scroll: ReturnType<typeof fakeScroll>;
const scrollBy = vi.fn();
beforeEach(() => {
  scroll = fakeScroll({ view: 600, track: 3720, width: 1000 });
  Object.assign(Element.prototype, { scrollBy });
});
afterEach(() => {
  scroll.reset();
  scrollBy.mockReset();
  Reflect.deleteProperty(Element.prototype, "scrollBy");
  observeScreen.reset();
});

const show = (props: Partial<HorizontalScrollProps> = {}) =>
  render(
    <HorizontalScroll label="Walks" {...props}>
      {["Varkala", "Spiti", "Hemis", "Tarkarli"].map((name) => (
        <a key={name} href={`#${name}`}>
          {name}
        </a>
      ))}
    </HorizontalScroll>,
  );
const stage = () => screen.getByRole("group", { name: /^Walks/ });

describe("US-MOT-35 HorizontalScroll", () => {
  it("moves its row sideways while it is pinned, and ends at the last panel", () => {
    show();
    const frames = scroll.playing()[0]?.frames ?? [];
    expect(frames.map(({ transform }) => transform)).toEqual([
      "translate3d(0px,0,0)",
      "translate3d(0px,0,0)",
      "translate3d(calc(var(--row-way) * 3120px),0,0)",
      "translate3d(calc(var(--row-way) * 3120px),0,0)",
    ]);
    // From its top at the view's top to its bottom at the view's bottom.
    expect(frames[1]?.offset).toBeCloseTo(600 / 4320);
    expect(frames[2]?.offset).toBeCloseTo(3720 / 4320);
  });

  it("shows how far along it is with a thin line, unless that is off", () => {
    const { container, unmount } = show();
    const line = container.querySelector("[class*=bottom-]");
    expect(line).toHaveAttribute("aria-hidden", "true");
    expect(scroll.playing().map(({ node }) => node)).toContain(line?.firstElementChild);
    unmount();
    show({ progress: false });
    expect(scroll.playing()).toHaveLength(1);
  });

  it("moves by a panel with the arrow keys, and to its ends with Home and End", async () => {
    show();
    scroll.scrollTo(0);
    await userEvent.tab();
    expect(stage()).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 1024, behavior: "smooth" });
    scroll.scrollTo(-1024);
    await userEvent.keyboard("{ArrowLeft}");
    expect(scrollBy).toHaveBeenLastCalledWith({ top: -1024, behavior: "smooth" });
    await userEvent.keyboard("{End}");
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 3120 - 1024, behavior: "smooth" });
  });

  it("turns the arrow keys round in right-to-left text", async () => {
    document.documentElement.style.direction = "rtl";
    show();
    scroll.scrollTo(0);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 1024, behavior: "smooth" });
    document.documentElement.style.direction = "";
  });

  it("brings a panel out of view in when focus goes to it", () => {
    show();
    scroll.scrollTo(0);
    const item = screen.getByRole("link", { name: "Hemis" }).closest("li") as HTMLElement;
    item.getBoundingClientRect = () => ({ left: 2072, right: 3072 }) as DOMRect;
    act(() => screen.getByRole("link", { name: "Hemis" }).focus());
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 2072, behavior: "instant" });
  });

  it("scrolls further for each step with a slower pace", async () => {
    show({ pace: 2 });
    scroll.scrollTo(0);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 2048, behavior: "smooth" });
  });

  it("is a plain vertical list under reduced motion", () => {
    systemReduces(true);
    show();
    expect(scroll.playing()).toHaveLength(0);
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByRole("list").className).toContain("flex-col");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(horizontalScrollPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as HorizontalScrollProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(4);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
