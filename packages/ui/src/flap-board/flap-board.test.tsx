import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { FlapBoard } from ".";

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

describe("US-MOT-23 FlapBoard", () => {
  it("changes the word every 3 s, and starts over after the last", () => {
    render(<FlapBoard words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    expect(read()).toBe("faster");
    wait(2999);
    expect(read()).toBe("faster");
    wait(1);
    expect(read()).toBe("calmer");
    wait(3000);
    expect(read()).toBe("yours");
    wait(3000);
    expect(read()).toBe("faster");
  });

  it("flips each cell that changes down in 3D, 40 ms after the one before", () => {
    const played = recordAnimations();
    render(<FlapBoard words={["abc", "xyz"]} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(3000);
    const falls = played.filter(({ node }) => node.matches("[data-half=falling]"));
    expect(falls.map(({ options }) => options.delay)).toEqual([0, 40, 80]);
    expect(falls[0]?.frames.map(({ transform }) => transform)).toEqual([
      "perspective(600px) rotateX(0deg)",
      "perspective(600px) rotateX(-90deg)",
    ]);
  });

  it("leaves a cell alone whose letter stays the same", () => {
    const played = recordAnimations();
    render(<FlapBoard words={["abc", "axc"]} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(3000);
    const cells = played.map(({ node }) => node.closest("[data-cell]"));
    expect(new Set(cells)).toEqual(new Set([item().querySelectorAll("[data-cell]")[1]]));
  });

  it("has a cell for every letter of its longest word", () => {
    render(<FlapBoard words={["ab", "abcde"]} data-testid="item" />);
    expect(item().querySelectorAll("[data-cell]")).toHaveLength(5);
  });

  it("sizes every cell to the widest letters, whatever its words use", () => {
    render(<FlapBoard words={["ill", "lil"]} data-testid="item" />);
    for (const cell of item().querySelectorAll("[data-cell]"))
      expect(cell.textContent).toMatch(/MW/);
  });

  it("is set smaller when its place is narrower than its cells", () => {
    const wide = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    const all = vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(440);
    const room = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(240);
    render(<FlapBoard words={words} data-testid="item" />);
    const board = item().querySelector("[data-cell]")?.parentElement;
    expect(board?.style.fontSize).toBe("0.49em");
    for (const spy of [wide, all, room]) spy.mockRestore();
  });

  it("holds under the pointer and while focus is inside, but not for a finger", () => {
    render(<FlapBoard words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    fireEvent(item(), new MouseEvent("pointerenter"));
    wait(6000);
    expect(read()).toBe("faster");
    fireEvent(item(), new MouseEvent("pointerleave"));
    wait(3000);
    expect(read()).toBe("calmer");
    act(() => screen.getByRole("button").focus());
    wait(6000);
    expect(read()).toBe("calmer");
    act(() => screen.getByRole("button").blur());
    fireEvent(item(), Object.assign(new MouseEvent("pointerenter"), { pointerType: "touch" }));
    wait(3000);
    expect(read()).toBe("yours");
  });

  it("has a button that pauses it and plays it again", () => {
    render(<FlapBoard words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    fireEvent.click(screen.getByRole("button", { name: "Pause the board" }));
    wait(6000);
    expect(read()).toBe("faster");
    fireEvent.click(screen.getByRole("button", { name: "Play the board" }));
    wait(3000);
    expect(read()).toBe("calmer");
  });

  it("reads only the word that shows, and never announces a change", async () => {
    vi.useRealTimers();
    const { container } = render(<FlapBoard words={words} data-testid="item" />);
    expect(item()).toHaveAttribute("aria-live", "off");
    expect(read()).toBe("faster");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab", () => {
    render(<FlapBoard words={words} data-testid="item" />);
    wait(6000);
    expect(read()).toBe("faster");
    act(() => observeScreen.show(item()));
    act(() => observeScreen.hideTab());
    wait(6000);
    expect(read()).toBe("faster");
  });

  it("keeps the first word, with no button, under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<FlapBoard words={words} data-testid="item" />);
    act(() => observeScreen.show(item()));
    wait(9000);
    expect(read()).toBe("faster");
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <FlapBoard words={words} data-testid="item" />
      </MotionConfig>,
    );
    act(() => observeScreen.show(item()));
    wait(9000);
    expect(read()).toBe("faster");
    expect(played).toHaveLength(0);
  });
});
