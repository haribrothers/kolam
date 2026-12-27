import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { MarqueeWall, type MarqueeWallProps } from ".";
import { marqueeWallPresets } from "./presets";

afterEach(() => {
  observeScreen.reset();
  Reflect.deleteProperty(Element.prototype, "animate");
});

const items = Array.from({ length: 10 }, (_, at) => ({
  src: `/${at}.webp`,
  alt: `Photo ${at + 1}`,
  href: `#${at + 1}`,
}));
const show = (props: Partial<MarqueeWallProps> = {}) =>
  render(<MarqueeWall items={items} label="Photos" {...props} />);
const wall = () => screen.getByRole("group", { name: "Photos" });
const lines = () => [...wall().querySelectorAll<HTMLElement>("[data-line]")];
const camera = () => lines()[0]?.closest<HTMLElement>("[style*='--wall-tile']");

/** The browser's animations, as far as the wall uses them. */
const watchAnimations = () => {
  const started: { target: Element; duration: number }[] = [];
  Element.prototype.animate = function (this: Element, _: unknown, options: unknown) {
    const { duration } = options as { duration: number };
    started.push({ target: this, duration });
    return {
      currentTime: 0,
      playbackRate: 1,
      play: vi.fn(),
      pause: vi.fn(),
      cancel: vi.fn(),
      effect: { target: this, getTiming: () => ({ duration }) },
    } as unknown as Animation;
  };
  return started;
};

describe("US-MOT-34 MarqueeWall", () => {
  it("reads and focuses each picture once, however often it repeats", () => {
    show();
    expect(wall().querySelectorAll("[data-tile]").length).toBeGreaterThan(40);
    expect(screen.getAllByRole("link")).toHaveLength(10);
    for (const { alt } of items) expect(screen.getByRole("link", { name: alt })).toBeVisible();
    for (const copy of wall().querySelectorAll("[data-tile][aria-hidden]"))
      expect(copy).toHaveAttribute("tabindex", "-1");
  });

  it("drifts on the diagonal: every column goes up at its own pace while the wall slides", () => {
    const started = watchAnimations();
    show();
    // Nothing is set up before it is seen, so with reduced motion nothing ever starts.
    expect(started).toHaveLength(0);
    act(() => observeScreen.show(wall()));
    const columns = started.filter(({ target }) => target.matches("[data-line]")).slice(0, 5);
    expect(new Set(columns.map(({ duration }) => Math.round(duration))).size).toBe(5);
    expect(started.some(({ target }) => !target.matches("[data-line]"))).toBe(true);
  });

  it("moves every column at one pace with no variance", () => {
    const started = watchAnimations();
    show({ variance: 0 });
    act(() => observeScreen.show(wall()));
    const columns = started.filter(({ target }) => target.matches("[data-line]"));
    expect(new Set(columns.map(({ duration }) => duration)).size).toBe(1);
  });

  it("flies toward the viewer row by row", () => {
    show({ mode: "fly" });
    const depths = lines().map((line) => Number(line.style.transform.match(/(-?\d+)px\)$/)?.[1]));
    expect(depths).toHaveLength(8);
    expect(new Set(depths).size).toBe(8);
    expect(screen.getAllByRole("link")).toHaveLength(10);
  });

  it("covers the whole height with rows at every moment of the flight", () => {
    show({ mode: "fly" });
    const rows = lines().map((line) => {
      const [, high = "", deep = ""] = line.style.transform.match(/([-\d.]+)cqh, (-?\d+)px/) ?? [];
      return { part: Math.floor((Number(high) * 1200) / (1200 - Number(deep)) / 25), deep };
    });
    // Each quarter of the height has two rows, half a loop apart, so one shows when one is gone.
    for (const part of [-2, -1, 0, 1])
      expect(rows.filter((row) => row.part === part)).toHaveLength(2);
    const parts = rows.map(({ part }) => part);
    expect(parts.slice(0, 4)).toEqual(parts.slice(4));
  });

  it("leans by tilt, turn and roll", () => {
    show({ tilt: 30, turn: -20, roll: 10 });
    const lean = camera()?.style.transform;
    expect(lean).toContain("30deg");
    expect(lean).toContain("-20deg");
    expect(lean).toContain("10deg");
  });

  it("holds under the pointer, off screen and in a hidden tab, and stops with Pause", async () => {
    show();
    act(() => observeScreen.show(wall()));
    expect(wall()).toHaveAttribute("data-playing");
    fireEvent.pointerEnter(wall(), { pointerType: "mouse" });
    expect(wall()).not.toHaveAttribute("data-playing");
    fireEvent.pointerLeave(wall());
    act(() => observeScreen.hideTab());
    expect(wall()).not.toHaveAttribute("data-playing");
    act(() => observeScreen.showTab());
    expect(wall()).toHaveAttribute("data-playing");
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    fireEvent.pointerLeave(wall());
    expect(wall()).not.toHaveAttribute("data-playing");
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("holds while a tile has focus", async () => {
    show();
    act(() => observeScreen.show(wall()));
    await userEvent.tab();
    expect(document.activeElement).toHaveAttribute("data-tile");
    expect(wall()).not.toHaveAttribute("data-playing");
  });

  it("stands still under reduced motion, with nothing to pause", () => {
    systemReduces(true);
    const started = watchAnimations();
    show({ followPointer: true });
    act(() => observeScreen.show(wall()));
    expect(started).toHaveLength(0);
    expect(wall()).toHaveAttribute("data-still");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
  });

  it("changes the wall with each preset", () => {
    const looks = Object.keys(marqueeWallPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as MarqueeWallProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
