import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { DepthRail, type DepthRailProps } from ".";
import { depthRailPresets } from "./presets";

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

const items = ["Cabin", "Pool", "Cliffs", "Tram", "Shore", "Camp"].map((alt) => ({
  src: `/${alt}.webp`,
  alt,
}));
const show = (props: Partial<DepthRailProps> = {}) =>
  render(<DepthRail items={items} label="Stays" {...props} />);
const rail = () => screen.getByRole("region", { name: "Stays" });
const stage = () => screen.getByRole("group", { name: "Cards" });
const cards = () => [...rail().querySelectorAll<HTMLElement>("[aria-roledescription=card]")];
const front = () => rail().querySelector("[data-front]")?.getAttribute("aria-label");
const place = (card: number) =>
  (cards()[card]?.style.transform.match(/translate3d\(([^)]+)\)/)?.[1] ?? "")
    .split(",")
    .map(Number.parseFloat);
const tint = (card: number) =>
  Number(cards()[card]?.style.getPropertyValue("--depth-tint") ?? Number.NaN);

describe("US-MOT-33 DepthRail", () => {
  it("stands the cards back along a rail, each further one dimmer and softer", () => {
    show();
    for (const card of [1, 2, 3]) {
      expect(place(card)[0]).toBeGreaterThan(place(card - 1)[0] ?? 0);
      expect(place(card)[2]).toBeLessThan(place(card - 1)[2] ?? 0);
      expect(tint(card)).toBeGreaterThan(tint(card - 1));
    }
    expect(tint(0)).toBe(0);
    expect(tint(1)).toBeCloseTo(0.2);
    expect(cards()[0]?.style.filter).toBe("none");
    expect(cards()[3]?.style.filter).toBe("blur(6px)");
    expect(cards()[1]?.style.transform).toContain("rotateY(-22deg)");
  });

  it("shows as many cards as depth asks for", () => {
    show({ depth: 3 });
    expect(cards().map((card) => card.style.visibility)).toEqual([
      "visible",
      "visible",
      "visible",
      "hidden",
      "hidden",
      "hidden",
    ]);
  });

  it("turns to the start side, and the other way round in right-to-left text", () => {
    const { unmount } = show({ turnSide: "start" });
    expect(place(1)[0]).toBeLessThan(0);
    unmount();
    render(
      <div dir="rtl" style={{ direction: "rtl" }}>
        <DepthRail items={items} label="Stays" />
      </div>,
    );
    expect(place(1)[0]).toBeLessThan(0);
  });

  it("moves with the buttons, the dots and the keys, and announces the card", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("2 of 6");
    expect(screen.getByText("2 of 6: Pool")).toHaveAttribute("aria-live", "polite");
    const dots = within(screen.getByRole("group", { name: "Choose a card" }));
    expect(dots.getByRole("button", { current: true })).toHaveAccessibleName("Card 2");
    await user.click(dots.getByRole("button", { name: "Card 5" }));
    expect(front()).toBe("5 of 6");
    act(() => stage().focus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(front()).toBe("1 of 6");
    await user.keyboard("{ArrowLeft}");
    expect(front()).toBe("6 of 6");
    await user.keyboard("{Home}");
    expect(front()).toBe("1 of 6");
  });

  it("ends at the last card with loop off", async () => {
    show({ loop: false, defaultIndex: 5 });
    expect(screen.getByRole("button", { name: "Next card" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    act(() => stage().focus());
    await userEvent.keyboard("{ArrowRight}");
    expect(front()).toBe("6 of 6");
  });

  it("moves with a drag, and leaves a finger that moves up to the page", () => {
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
    drag(10, 200);
    expect(front()).toBe("1 of 6");
    drag(-170, 5);
    expect(front()).not.toBe("1 of 6");
  });

  it("goes on by itself with autoplay, waits under the pointer and stops with Pause", () => {
    vi.useFakeTimers();
    show({ autoplay: true });
    act(() => observeScreen.show(rail()));
    act(() => vi.advanceTimersByTime(4800));
    expect(front()).toBe("2 of 6");
    fireEvent.pointerEnter(stage(), { pointerType: "mouse" });
    expect(rail()).not.toHaveAttribute("data-playing");
    fireEvent.pointerLeave(stage());
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(rail()).not.toHaveAttribute("data-playing");
  });

  it("lies in a flat row under reduced motion, with no autoplay", async () => {
    systemReduces(true);
    show({ autoplay: true });
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    for (const card of cards()) expect(card.style.transform).toMatch(/^translateX\([^)]+\)$/);
    await userEvent.click(screen.getByRole("button", { name: "Previous card" }));
    expect(front()).toBe("6 of 6");
    expect(cards()[5]?.style.transform).toBe("translateX(0px)");
  });

  it("changes the rail and the look with each preset", () => {
    const looks = Object.keys(depthRailPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as DepthRailProps["preset"] });
      const markup = container.innerHTML;
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show({ autoplay: true });
    expect((await axe(container)).violations).toEqual([]);
  });
});
