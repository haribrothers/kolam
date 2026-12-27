import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { fakeScroll } from "../../test/scroll";
import { ScrollCards, type ScrollCardsProps } from ".";
import { scrollCardsPresets } from "./presets";

// Everything is 300 px tall in a 600 px view, the track too.
let scroll: ReturnType<typeof fakeScroll>;
beforeEach(() => {
  scroll = fakeScroll({ view: 600, track: 300 });
});
afterEach(() => {
  scroll.reset();
  observeScreen.reset();
});

const show = (props: Partial<ScrollCardsProps> = {}) =>
  render(
    <ScrollCards {...props}>
      {["Warp", "Weft", "Border"].map((part) => (
        <a key={part} href={`#${part}`}>
          {part}
        </a>
      ))}
    </ScrollCards>,
  );
const items = () => screen.getAllByRole("listitem");
const ends = (at: number, key: "transform" | "opacity" | "filter") =>
  scroll.playing()[at]?.frames.at(-1)?.[key];

describe("US-MOT-35 ScrollCards", () => {
  it("pins each card 12 px under the one before, from 12% down the view", () => {
    show();
    expect(items().map((item) => item.style.top)).toEqual([
      "calc(var(--pile-view) * 0.12 + 0px)",
      "calc(var(--pile-view) * 0.12 + 12px)",
      "calc(var(--pile-view) * 0.12 + 24px)",
    ]);
    expect(items()[0]?.className).toContain("sticky");
  });

  it("scales a covered card to 96%, and as far back again for the next one", () => {
    show();
    expect(ends(2, "transform")).toBe("scale(0.96) rotate(0deg)");
    expect(ends(0, "transform")).toBe("scale(0.9216) rotate(0deg)");
  });

  it("dims a covered card, and blurs and turns it when asked", () => {
    show({ blur: 2, tilt: 3 });
    expect(ends(3, "opacity")).toBe(0.15);
    expect(ends(2, "filter")).toBe("blur(2px)");
    expect(ends(2, "transform")).toContain("rotate(-3deg)");
    expect(ends(0, "transform")).toContain("rotate(3deg)");
  });

  it("leaves the last card as it is", () => {
    show();
    const last = items()[2]?.firstElementChild;
    expect(scroll.playing().map(({ node }) => node)).not.toContain(last);
  });

  it("keeps every keyframe in order, whatever the sizes", () => {
    show({ distance: 0, offset: 40, top: 30 });
    for (const { frames } of scroll.playing()) {
      const offsets = frames.map(({ offset }) => Number(offset));
      expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    }
  });

  it("lets every card go at the same time, after a moment", () => {
    show();
    const rooms = items().map((item) => item.style.marginBottom);
    // Each pins 12 px higher than the next, so each ends its pin with 12 px more under it.
    expect(rooms[0]).toContain("24px");
    expect(rooms[1]).toContain("12px");
    expect(rooms[2]).toContain("0px");
    expect(screen.getByRole("list").className).toContain("after:h-[calc(var(--pile-view)*0.3)]");
  });

  it("scrolls back to a covered card when focus goes into it", () => {
    show();
    const scrollBy = vi.fn();
    Object.assign(Element.prototype, { scrollBy });
    scroll.scrollTo(-600);
    act(() => screen.getByRole("link", { name: "Warp" }).focus());
    expect(scrollBy).toHaveBeenCalledWith({ top: -672, behavior: "instant" });
    Reflect.deleteProperty(Element.prototype, "scrollBy");
  });

  it("is a plain list under reduced motion", () => {
    systemReduces(true);
    show();
    expect(scroll.playing()).toHaveLength(0);
    expect(items()[0]?.className).not.toContain("sticky");
    expect(items()[0]?.style.top).toBe("");
    expect(screen.getByRole("list").style.gap).toBe("40px");
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(scrollCardsPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as ScrollCardsProps["preset"] });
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
