import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { CoverRail, type CoverRailProps } from ".";
import { coverRailPresets } from "./presets";

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

const items = ["Hills", "Tram", "Fern", "Shore", "Pool"].map((alt) => ({
  src: `/${alt}.webp`,
  alt,
  caption: `${alt}, a record`,
}));
const show = (props: Partial<CoverRailProps> = {}) =>
  render(<CoverRail items={items} label="Records" defaultIndex={2} {...props} />);
const rail = () => screen.getByRole("region", { name: "Records" });
const stage = () => screen.getByRole("group", { name: "Cards" });
const cards = () => [...rail().querySelectorAll<HTMLElement>("[aria-roledescription=card]")];
const front = () => rail().querySelector("[data-front]")?.getAttribute("aria-label");
const moved = (card: number) => cards()[card]?.style.transform ?? "";
const across = (card: number) => Number.parseFloat(moved(card).split("translate3d(")[1] ?? "");

describe("US-MOT-33 CoverRail", () => {
  it("faces the middle card to the viewer and angles the others away at 45°, overlapping", () => {
    show({ cardWidth: 200 });
    expect(across(2)).toBe(0);
    expect(moved(2)).toMatch(/rotateY\(-?0deg\)/);
    expect(moved(3)).toContain("rotateY(-45deg)");
    expect(moved(1)).toContain("rotateY(45deg)");
    expect(across(3)).toBe(-across(1));
    // Two angled cards are 141 px wide to the eye, and stand nearer together than that.
    expect(across(4) - across(3)).toBeLessThan(141);
  });

  it("bends the rail into an arc with shape curved, down or up", () => {
    const down = () => Number.parseFloat(moved(4).split(",")[1] ?? "");
    const { unmount } = show({ shape: "curved" });
    expect(down()).toBeGreaterThan(10);
    expect(moved(4)).not.toContain("rotateZ(0deg)");
    unmount();
    show({ shape: "curved", bend: -3 });
    expect(down()).toBeLessThan(-10);
  });

  it("cuts the cards into strips for a wave, and names each picture once", () => {
    show({ shape: "curved", wave: 0.5 });
    expect(cards()[0]?.querySelectorAll("[data-strip]").length).toBeGreaterThan(6);
    expect(screen.getAllByRole("img")).toHaveLength(items.length);
  });

  it("moves with the buttons, the arrow keys, Home and End, and announces the card", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    show({ onChange });
    await user.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("4 of 5");
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByText("4 of 5: Shore")).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    expect(front()).toBe("3 of 5");
    act(() => stage().focus());
    await user.keyboard("{ArrowLeft}");
    expect(front()).toBe("2 of 5");
    await user.keyboard("{End}");
    expect(front()).toBe("5 of 5");
    expect(screen.getByRole("button", { name: "Next card" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.keyboard("{ArrowRight}");
    expect(front()).toBe("5 of 5");
    await user.keyboard("{Home}");
    expect(front()).toBe("1 of 5");
  });

  it("goes the other way in right-to-left text", async () => {
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <CoverRail items={items} label="Records" defaultIndex={2} />
      </div>,
    );
    act(() => stage().focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(front()).toBe("4 of 5");
    expect(across(4)).toBeLessThan(0);
  });

  it("follows a drag, lands on a card, and leaves a finger that moves up to the page", () => {
    show();
    const drag = (dx: number, dy: number) => {
      const at = (share: number) => ({
        pointerId: 1,
        pointerType: "touch",
        clientX: 300 + dx * share,
        clientY: 200 + dy * share,
      });
      fireEvent.pointerDown(stage(), at(0));
      fireEvent.pointerMove(stage(), at(0.1));
      fireEvent.pointerMove(stage(), at(1));
      fireEvent.pointerUp(stage(), at(1));
    };
    drag(20, 260);
    expect(front()).toBe("3 of 5");
    drag(-160, 10);
    expect(front()).not.toBe("3 of 5");
  });

  it("fades the ends of the rail by edgeFade", () => {
    show({ edgeFade: 0.2 });
    expect(stage().getAttribute("style")).toMatch(/black 20(\.0)?%/);
  });

  it("opens the middle card in a dialog with openOnClick, and brings focus back", async () => {
    const user = userEvent.setup();
    show({ openOnClick: true });
    await user.click(screen.getByRole("button", { name: "Open Shore" }));
    expect(front()).toBe("4 of 5");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open Shore" }));
    expect(await screen.findByRole("dialog", { name: "Shore, a record" })).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Open Shore" })).toHaveFocus();
  });

  it("goes on by itself with autoplay, waits under the pointer and stops with Pause", () => {
    vi.useFakeTimers();
    show({ autoplay: true, interval: 2, defaultIndex: 4 });
    act(() => observeScreen.show(rail()));
    act(() => vi.advanceTimersByTime(4000));
    // From the last card it goes back to the first.
    expect(front()).toBe("1 of 5");
    fireEvent.pointerEnter(stage(), { pointerType: "mouse" });
    expect(rail()).not.toHaveAttribute("data-playing");
    fireEvent.pointerLeave(stage());
    expect(rail()).toHaveAttribute("data-playing");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(rail()).not.toHaveAttribute("data-playing");
  });

  it("lies in a flat row under reduced motion, with no autoplay", async () => {
    systemReduces(true);
    show({ autoplay: true, shape: "curved", wave: 1 });
    expect(rail()).toHaveAttribute("data-still");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    for (const [card] of cards().entries()) expect(moved(card)).toMatch(/^translateX\([^)]+\)$/);
    await userEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(moved(3)).toBe("translateX(0px)");
  });

  it("changes shape and look with each preset", () => {
    const looks = Object.keys(coverRailPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as CoverRailProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ openOnClick: true });
    expect((await axe(container)).violations).toEqual([]);
  });
});
