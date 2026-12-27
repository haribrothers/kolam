import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { WordCycle } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const words = ["faster", "calmer", "yours"];
const item = () => screen.getByTestId("item");
/** What a screen reader finds. */
const read = () =>
  [...item().children].find((part) => !part.ariaHidden && part.matches("span"))?.textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("US-MOT-23 WordCycle", () => {
  it("changes the word every 2.4 s, and starts over after the last", () => {
    render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    expect(read()).toBe("faster");
    wait(2399);
    expect(read()).toBe("faster");
    wait(1);
    expect(read()).toBe("calmer");
    wait(2400);
    expect(read()).toBe("yours");
    wait(2400);
    expect(read()).toBe("faster");
  });

  it("sends the old word up and out and brings the new one in from below", () => {
    const played = recordAnimations();
    render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(2400);
    const move = (text: string) =>
      played.find(({ node, frames }) => node.textContent === text && frames[0]?.transform)?.frames;
    expect(move("faster")?.at(-1)).toEqual({ transform: "translateY(-1.15em)", opacity: 0 });
    expect(move("calmer")).toEqual([{ transform: "translateY(1.15em)" }, { transform: "none" }]);
  });

  it("eases its box to the new word's width", () => {
    const played = recordAnimations();
    // "faster" is 70 px wide and "calmer" 100, in a box with 20 px of its own.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.word ? (this.textContent === "faster" ? 70 : 100) : 120;
    });
    render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(2400);
    vi.restoreAllMocks();
    expect(played.find(({ options }) => options.id === "room")?.frames).toEqual([
      { width: "90px" },
      { width: "120px" },
    ]);
  });

  it("holds the width of its widest word with stableWidth", () => {
    render(<WordCycle words={words} stableWidth data-testid="item" />);
    const spares = [...item().querySelectorAll(".invisible")].map((spare) => spare.textContent);
    expect(spares).toEqual(words);
  });

  it("holds under the pointer and while focus is inside, but not for a finger", () => {
    render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    fireEvent(item(), new MouseEvent("pointerenter"));
    wait(4800);
    expect(read()).toBe("faster");
    fireEvent(item(), new MouseEvent("pointerleave"));
    wait(2400);
    expect(read()).toBe("calmer");
    act(() => screen.getByRole("button").focus());
    wait(4800);
    expect(read()).toBe("calmer");
    act(() => screen.getByRole("button").blur());
    fireEvent(item(), Object.assign(new MouseEvent("pointerenter"), { pointerType: "touch" }));
    wait(2400);
    expect(read()).toBe("yours");
  });

  it("has a button that pauses it and plays it again", () => {
    render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    fireEvent.click(screen.getByRole("button", { name: "Pause the words" }));
    wait(4800);
    expect(read()).toBe("faster");
    fireEvent.click(screen.getByRole("button", { name: "Play the words" }));
    wait(2400);
    expect(read()).toBe("calmer");
  });

  it("reads only the word that shows, and never announces a change", async () => {
    vi.useRealTimers();
    const { container } = render(<WordCycle words={words} data-testid="item" />);
    expect(item()).toHaveAttribute("aria-live", "off");
    expect(read()).toBe("faster");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab", () => {
    render(<WordCycle words={words} data-testid="item" />);
    wait(4800);
    expect(read()).toBe("faster");
    act(() => observeScreen.show(item()));
    act(() => observeScreen.hideTab());
    wait(4800);
    expect(read()).toBe("faster");
  });

  it("keeps the first word, with no button, under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<WordCycle words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(7200);
    expect(read()).toBe("faster");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <WordCycle words={words} data-testid="item" />
      </MotionConfig>,
    );
    act(() => observeScreen.show(item()));
    wait(7200);
    expect(read()).toBe("faster");
    expect(played).toHaveLength(0);
  });
});
