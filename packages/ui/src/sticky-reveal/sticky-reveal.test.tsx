import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { StickyReveal, type StickyRevealProps } from ".";
import { stickyRevealPresets } from "./presets";

const steps = ["Pick", "Meet", "Arrive"].map((title) => ({
  title,
  text: `${title}, then the next.`,
  src: `/${title}.webp`,
  alt: `${title} picture`,
}));
const show = (props: Partial<StickyRevealProps> = {}) =>
  render(<StickyReveal steps={steps} {...props} />);
const items = () => screen.getAllByRole("listitem");
const layers = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>("[data-place]")].map((one) => one.dataset.place);
const scrollTo = (step: number) =>
  act(() => {
    for (const [at, item] of items().entries()) if (at !== step) observeScreen.hide(item);
    observeScreen.show(items()[step] as HTMLElement);
  });

afterEach(() => observeScreen.reset());

describe("US-MOT-35 StickyReveal", () => {
  it("shows the first step's picture at the start", () => {
    const { container } = show();
    expect(layers(container)).toEqual(["now", "after", "after"]);
    expect(items()[0]).toHaveAttribute("data-current");
  });

  it("changes the pinned picture to match the step in view, both ways", () => {
    const onChange = vi.fn();
    const { container } = show({ onChange });
    scrollTo(1);
    expect(layers(container)).toEqual(["before", "now", "after"]);
    scrollTo(2);
    scrollTo(1);
    expect(layers(container)).toEqual(["before", "now", "after"]);
    expect(onChange.mock.calls).toEqual([[1], [2], [1]]);
  });

  it("keeps the step in view at full strength and the others muted", () => {
    show();
    scrollTo(1);
    const words = (step: number) =>
      within(items()[step] as HTMLElement).getByText(steps[step]?.title ?? "").parentElement;
    expect(words(1)?.className).not.toContain("text-muted-foreground");
    expect(words(0)?.className).toContain("lg:text-muted-foreground");
    expect(words(2)?.className).toContain("lg:text-muted-foreground");
  });

  it("gives way by a fade, a slide or a wipe", () => {
    const waiting = (effect: StickyRevealProps["effect"]) => {
      const { container, unmount } = show({ effect });
      const name = container.querySelector("[data-place=after]")?.className ?? "";
      unmount();
      return name;
    };
    expect(waiting("fade")).toContain("opacity-0");
    expect(waiting("slide")).toContain("translate-y-full");
    expect(waiting("wipe")).toContain("clip-path");
  });

  it("gives each step its own picture on a small screen, before its words", () => {
    show();
    const [picture, words] = items()[1]?.children ?? [];
    expect(within(picture as HTMLElement).getByRole("img")).toHaveAttribute("alt", "Meet picture");
    expect(picture?.className).toContain("lg:hidden");
    expect(words).toHaveTextContent("Meet");
  });

  it("puts the picture on the start side when asked", () => {
    const { container } = show({ side: "start" });
    expect(container.querySelector("ol + div")?.className).toContain("-order-1");
  });

  it("numbers the steps when asked", () => {
    show({ numbers: true });
    expect(screen.getByText("03")).toHaveAttribute("aria-hidden", "true");
  });

  it("swaps with no transition under reduced motion", () => {
    systemReduces(true);
    const { container } = show();
    scrollTo(2);
    expect(layers(container)).toEqual(["before", "before", "now"]);
    for (const layer of container.querySelectorAll("[data-place]"))
      expect(layer.className).toMatch(/(^| )transition-none/);
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(stickyRevealPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as StickyRevealProps["preset"] });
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
