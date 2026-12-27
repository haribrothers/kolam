import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { FlipCard, type FlipCardProps } from ".";

afterEach(() => observeScreen.reset());

const show = (props: Partial<FlipCardProps> = {}) =>
  render(
    <FlipCard
      front={<p>Valley of Flowers</p>}
      back={<a href="#days">Day by day</a>}
      onFlippedChange={props.onFlippedChange ?? vi.fn()}
      {...props}
    />,
  );
const root = () => document.querySelector("[data-slot=flip-card]") as HTMLElement;
const plane = () => root().firstElementChild as HTMLElement;
const face = (side: string) => root().querySelector(`[data-face=${side}]`) as HTMLElement;
const press = () =>
  root().querySelector<HTMLElement>("[data-face]:not([inert]) [data-turn]") as HTMLElement;

/** Drags across a card 200 px wide. Slowly by default, so that letting go is no flick. */
function drag(dx: number, { dy = 0, slowly = true, type = "mouse" } = {}) {
  root().getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 260 }) as DOMRect;
  const at = (kind: "pointerDown" | "pointerMove" | "pointerUp", share: number, time: number) => {
    const event = {
      pointerId: 1,
      pointerType: type,
      clientX: 10 + dx * share,
      clientY: dy * share,
    };
    const now = vi.spyOn(Event.prototype, "timeStamp", "get").mockReturnValue(time);
    fireEvent[kind](root(), event);
    now.mockRestore();
  };
  at("pointerDown", 0, 1000);
  at("pointerMove", 0.1, 1040);
  at("pointerMove", 1, 1080);
  if (slowly) at("pointerMove", 1, 1400);
  at("pointerUp", 1, slowly ? 1420 : 1085);
}

describe("US-MOT-30 FlipCard", () => {
  it("turns 180° by click, Enter and Space", async () => {
    const user = userEvent.setup();
    show();
    expect(plane().style.transform).toContain("rotateY(0deg)");
    await user.click(press());
    expect(plane().style.transform).toContain("rotateY(180deg)");
    await user.keyboard("{Enter}");
    // On in the same direction, never unwinding.
    expect(plane().style.transform).toContain("rotateY(360deg)");
    await user.keyboard(" ");
    expect(plane().style.transform).toContain("rotateY(540deg)");
    expect(root()).toHaveAttribute("data-flipped");
  });

  it("keeps the side that faces away out of the accessibility tree and the tab order", async () => {
    const user = userEvent.setup();
    show();
    expect(face("back")).toHaveAttribute("inert");
    await user.click(screen.getByRole("button", { name: "Turn to the back" }));
    expect(face("front")).toHaveAttribute("inert");
    expect(face("back")).not.toHaveAttribute("inert");
    // Focus is on the side that came round, and the link on it is next.
    expect(screen.getByRole("button", { name: "Turn to the front" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Day by day" })).toHaveFocus();
  });

  it("turns with the hand, and finishes the turn past halfway", () => {
    const onFlippedChange = vi.fn();
    show({ onFlippedChange });
    drag(130);
    expect(onFlippedChange).toHaveBeenCalledWith(true);
    expect(root()).toHaveAttribute("data-flipped");
  });

  it("springs back when it is let go before halfway", () => {
    const onFlippedChange = vi.fn();
    show({ onFlippedChange });
    drag(70);
    expect(onFlippedChange).not.toHaveBeenCalled();
    expect(plane().style.transform).toContain("rotateY(0deg)");
  });

  it("finishes the turn on a flick, short as it is", () => {
    const onFlippedChange = vi.fn();
    show({ onFlippedChange });
    drag(60, { slowly: false });
    expect(onFlippedChange).toHaveBeenCalledWith(true);
  });

  it("leaves an up or down drag to the page", () => {
    show();
    drag(20, { dy: 160, type: "touch" });
    expect(plane().style.transform).toContain("rotateY(0deg)");
    expect(root().className).toContain("touch-pan-y");
  });

  it("doesn't turn with the hand when drag is off", () => {
    const onFlippedChange = vi.fn();
    show({ drag: false, onFlippedChange });
    drag(150);
    expect(onFlippedChange).not.toHaveBeenCalled();
  });

  it("swaps its sides with a fade under reduced motion", async () => {
    systemReduces(true);
    show();
    await userEvent.click(press());
    expect(plane().style.transform).toBe("");
    expect(face("front").className).toContain("opacity-0");
    expect(face("back").className).not.toContain("opacity-0");
    expect(face("back").className).toContain("transition-opacity");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
