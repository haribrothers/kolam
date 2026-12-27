import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Card } from "../card";
import { CardDeck, type CardDeckProps } from ".";

const animate = vi.fn((..._args: unknown[]) => ({ cancel() {} }) as unknown as Animation);
afterEach(() => {
  observeScreen.reset();
  animate.mockClear();
  Reflect.deleteProperty(Element.prototype, "animate");
});

const names = ["Meera", "Arjun", "Kavya", "Dev", "Nila"];
const show = (props: Partial<CardDeckProps> = {}) =>
  render(
    <CardDeck label="Letters" entrance="none" {...props}>
      {names.map((name) => (
        <Card key={name}>{name}</Card>
      ))}
    </CardDeck>,
  );
const deck = () => screen.getByRole("region", { name: "Letters" });
const cards = () => [...deck().querySelectorAll<HTMLElement>("[role=group]")];
const front = () => deck().querySelector("[data-front]")?.textContent;
const stage = () => deck().firstElementChild as HTMLElement;

/** Drags the front card by `dx`, holding it still before letting go unless it is a swipe. */
function drag(dx: number, { swipe = false, dy = 0, type = "mouse" } = {}) {
  const card = deck().querySelector("[data-front]") as HTMLElement;
  const at = (kind: "pointerDown" | "pointerMove" | "pointerUp", share: number, time: number) => {
    const now = vi.spyOn(Event.prototype, "timeStamp", "get").mockReturnValue(time);
    fireEvent[kind](kind === "pointerDown" ? card : stage(), {
      pointerId: 1,
      pointerType: type,
      clientX: 200 + dx * share,
      clientY: 100 + dy * share,
    });
    now.mockRestore();
  };
  at("pointerDown", 0, 1000);
  at("pointerMove", 0.5, 1040);
  at("pointerMove", 1, 1080);
  if (!swipe) at("pointerMove", 1, 1400);
  at("pointerUp", 1, swipe ? 1085 : 1420);
}

describe("US-MOT-30 CardDeck", () => {
  it("sends the front card to the back when it is dragged past 120 px", () => {
    const onChange = vi.fn();
    show({ onChange });
    expect(front()).toBe("Meera");
    drag(110);
    expect(front()).toBe("Meera");
    drag(130);
    expect(front()).toBe("Arjun");
    expect(onChange).toHaveBeenCalledWith(1);
    // The one that flew off is now the last: every other card lies over it.
    const depth = cards().map((card) => Number(card.style.zIndex));
    expect(Math.min(...depth)).toBe(depth[0]);
  });

  it("fades a card out at the sides of the box while it is off the deck, not at rest", () => {
    show();
    expect(stage()).not.toHaveAttribute("data-loose");
    fireEvent.pointerDown(deck().querySelector("[data-front]") as HTMLElement, {
      pointerId: 1,
      clientX: 200,
    });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 260 });
    expect(stage()).toHaveAttribute("data-loose");
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 260 });
    expect(stage()).not.toHaveAttribute("data-loose");
  });

  it("sends it off on a swipe too, and leaves up and down to the page", () => {
    show();
    drag(-60, { swipe: true, type: "touch" });
    expect(front()).toBe("Arjun");
    drag(40, { swipe: true, dy: 200, type: "touch" });
    expect(front()).toBe("Arjun");
    expect(stage().className).toContain("touch-pan-y");
  });

  it("does the same with Next, Previous and the arrow keys", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("Arjun");
    await user.click(screen.getByRole("button", { name: "Previous card" }));
    expect(front()).toBe("Meera");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(front()).toBe("Kavya");
    await user.keyboard("{ArrowLeft}");
    expect(front()).toBe("Arjun");
  });

  it('announces "Card 2 of 5" politely when the deck changes', async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(screen.getByText("Card 2 of 5")).toHaveAttribute("aria-live", "polite");
  });

  it("lets only the front card of a pile be reached, and every card of a fan", async () => {
    const { unmount } = show();
    expect(cards().filter((card) => !card.hasAttribute("inert"))).toHaveLength(1);
    unmount();
    show({ layout: "fan" });
    expect(cards().filter((card) => !card.hasAttribute("inert"))).toHaveLength(5);
  });

  it("raises the card of a fan that has focus, over its neighbours", async () => {
    show({ layout: "fan" });
    await userEvent.tab();
    const [first] = cards();
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute("data-raised");
    expect(first?.style.transform).toContain("scale(1.06");
    expect(Number(first?.style.zIndex)).toBeGreaterThan(5);
  });

  it("springs the cards in one after another when it comes into view", () => {
    Element.prototype.animate = animate as never;
    show({ entrance: "spring" });
    expect(cards().every((card) => card.hasAttribute("data-waiting"))).toBe(true);
    observeScreen.show(deck());
    expect(cards().some((card) => card.hasAttribute("data-waiting"))).toBe(false);
    const delays = animate.mock.calls
      .filter(([steps]) => "transform" in ((steps as Keyframe[])[0] ?? {}))
      .map(([, timing]) => (timing as KeyframeAnimationOptions).delay);
    expect(delays).toHaveLength(5);
    expect(new Set(delays).size).toBe(5);
  });

  it("changes cards with a fade under reduced motion", async () => {
    systemReduces(true);
    Element.prototype.animate = animate as never;
    show({ entrance: "spring" });
    await userEvent.click(screen.getByRole("button", { name: "Next card" }));
    expect(front()).toBe("Arjun");
    expect(animate.mock.calls.map(([steps]) => steps)).toEqual([[{ opacity: 0 }, { opacity: 1 }]]);
  });

  it("has no accessibility problems, piled or fanned", async () => {
    const { container, unmount } = show();
    expect((await axe(container)).violations).toEqual([]);
    unmount();
    const fan = show({ layout: "fan" });
    expect((await axe(fan.container)).violations).toEqual([]);
  });
});
