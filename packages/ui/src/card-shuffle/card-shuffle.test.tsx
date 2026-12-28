import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Card } from "../card";
import { CardShuffle, type CardShuffleProps } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const show = (props: Partial<CardShuffleProps> = {}) => {
  const shown = render(
    <CardShuffle label="Journeys" {...props}>
      {["Konkan", "Spiti", "Munnar"].map((name) => (
        <Card key={name}>{name}</Card>
      ))}
    </CardShuffle>,
  );
  act(() => observeScreen.show(stack()));
  return shown;
};
const stack = () => screen.getByRole("region", { name: "Journeys" });
const front = () => stack().querySelector("[data-front]")?.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const button = (name: string) => screen.getByRole("button", { name });

describe("US-MOT-30 CardShuffle", () => {
  it("brings the next card forward every 4 s", () => {
    show();
    expect(front()).toBe("Konkan");
    pass(3900);
    expect(front()).toBe("Konkan");
    pass(200);
    expect(front()).toBe("Spiti");
    pass(4000);
    expect(front()).toBe("Munnar");
  });

  it("stands the cards behind one another in 3D", () => {
    show();
    const places = [...stack().querySelectorAll<HTMLElement>("[role=group]")].map(
      (card) => card.style.transform,
    );
    expect(new Set(places).size).toBe(3);
    expect(places[2]).toMatch(/translate3d|translateZ/);
  });

  it("waits while the pointer is over it or focus is in it", () => {
    show();
    fireEvent.pointerEnter(stack(), { pointerType: "mouse" });
    pass(9000);
    expect(front()).toBe("Konkan");
    fireEvent.pointerLeave(stack());
    act(() => button("Next card").focus());
    pass(9000);
    expect(front()).toBe("Konkan");
    act(() => button("Next card").blur());
    pass(4100);
    expect(front()).toBe("Spiti");
  });

  it("moves and fades a card in one animation, so neither runs ahead of the other", () => {
    const animate = vi.fn((_steps: Keyframe[], _options: KeyframeAnimationOptions) => ({}));
    Object.defineProperty(Element.prototype, "animate", { configurable: true, value: animate });
    try {
      show();
      animate.mockClear();
      fireEvent.click(button("Next card"));
      const fades = animate.mock.calls.filter(([steps]) =>
        steps.some(({ opacity }) => opacity !== undefined),
      );
      expect(fades).toHaveLength(1);
      expect(fades[0]?.[0].filter(({ transform }) => transform !== undefined)).toHaveLength(4);
    } finally {
      Reflect.deleteProperty(Element.prototype, "animate");
    }
  });

  it("stops a card on its way in a hidden tab, and lets it go on after", () => {
    show();
    const move = { playState: "running", pause: vi.fn(), play: vi.fn() };
    move.pause.mockImplementation(() => (move.playState = "paused"));
    stack().getAnimations = () => [move as unknown as Animation];
    act(() => observeScreen.hideTab());
    expect(move.pause).toHaveBeenCalledOnce();
    expect(move.play).not.toHaveBeenCalled();
    act(() => observeScreen.showTab());
    expect(move.play).toHaveBeenCalledOnce();
  });

  it("has a pause button", () => {
    show();
    fireEvent.click(button("Pause"));
    pass(9000);
    expect(front()).toBe("Konkan");
    fireEvent.click(button("Play"));
    pass(4100);
    expect(front()).toBe("Spiti");
  });

  it("announces a card that was asked for, not one that comes round by itself", () => {
    show();
    pass(4100);
    expect(stack().querySelector("[aria-live=polite]")).toHaveTextContent(/^$/);
    fireEvent.click(button("Next card"));
    expect(screen.getByText("Card 3 of 3")).toHaveAttribute("aria-live", "polite");
  });

  it("doesn't play by itself under reduced motion, and its buttons still change the card", () => {
    systemReduces(true);
    show();
    pass(12_000);
    expect(front()).toBe("Konkan");
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    fireEvent.click(button("Next card"));
    expect(front()).toBe("Spiti");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });
});
