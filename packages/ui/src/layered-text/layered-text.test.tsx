import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { LayeredText } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

const word = () => screen.getByTestId("word");
const layers = () => [...word().querySelectorAll<HTMLElement>("[data-layer]")];
const stack = () => word().firstElementChild as HTMLElement;
/** How far each em of depth shows to the side and below: -tan of the lean. */
const lean = () => ["--k-x", "--k-y"].map((name) => Number(stack().style.getPropertyValue(name)));
const tan = (degrees: number) => Math.tan((degrees * Math.PI) / 180);
const settle = () => act(() => vi.advanceTimersByTime(3000));
const over = (type: string, pointerType: string) => {
  word().getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
  const event = new MouseEvent(type, { bubbles: true, clientX: 200, clientY: 0 });
  fireEvent(word(), Object.assign(event, { pointerType }));
};

describe("US-MOT-25 LayeredText", () => {
  it("stacks 6 layers in muted-foreground behind the word, and takes 2 to 10", () => {
    const { rerender } = render(<LayeredText data-testid="word">Kolam</LayeredText>);
    expect(layers()).toHaveLength(6);
    const depth = (layer?: HTMLElement) =>
      Number(/\*([\d.]+)em/.exec(layer?.style.transform ?? "")?.[1]);
    const depths = layers().map(depth);
    expect(depths).toEqual([...depths].sort((a, b) => b - a));
    const steps = depths.slice(1).map((at, place) => (depths[place] ?? 0) - at);
    for (const step of steps) expect(step).toBeCloseTo(0.2);
    for (const [asked, shown] of [
      [1, 2],
      [8, 8],
      [40, 10],
    ] as const) {
      rerender(
        <LayeredText layers={asked} data-testid="word">
          Kolam
        </LayeredText>,
      );
      expect(layers()).toHaveLength(shown);
    }
  });

  it("leans toward the pointer up to --tilt-max on a spring, and back when it leaves", () => {
    render(<LayeredText data-testid="word">Kolam</LayeredText>);
    act(() => observeScreen.show(word()));
    const rest = lean();
    over("pointermove", "mouse");
    settle();
    const [x, y] = lean();
    expect(x).toBeCloseTo(-tan(8), 3);
    expect(y).toBeCloseTo(tan(8), 3);
    fireEvent.pointerLeave(word());
    settle();
    expect(lean()).toEqual(rest);
  });

  it("shows its sides at rest, in solid colours", () => {
    render(<LayeredText data-testid="word">Kolam</LayeredText>);
    const [x, y] = lean();
    expect(Math.abs(x ?? 0)).toBeGreaterThan(tan(4));
    expect(Math.abs(y ?? 0)).toBeGreaterThan(tan(4));
    for (const layer of layers()) expect(layer.style.opacity).toBe("");
  });

  it("stays at rest on touch", () => {
    render(<LayeredText data-testid="word">Kolam</LayeredText>);
    act(() => observeScreen.show(word()));
    const rest = lean();
    over("pointermove", "touch");
    settle();
    expect(lean()).toEqual(rest);
  });

  it("is read once: every copy is hidden", async () => {
    vi.useRealTimers();
    const { container } = render(
      <h1>
        <LayeredText>Kolam</LayeredText>
      </h1>,
    );
    expect(screen.getByRole("heading", { name: "Kolam" })).toHaveTextContent(/^Kolam$/);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stays at rest under reduced motion", () => {
    systemReduces(true);
    const { unmount } = render(<LayeredText data-testid="word">Kolam</LayeredText>);
    act(() => observeScreen.show(word()));
    const rest = lean();
    over("pointermove", "mouse");
    settle();
    expect(lean()).toEqual(rest);
    expect(word()).not.toHaveAttribute("tabindex");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <LayeredText data-testid="word">Kolam</LayeredText>
      </MotionConfig>,
    );
    expect(word()).toHaveAttribute("data-still");
  });
});
