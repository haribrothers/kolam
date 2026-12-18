import { act, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionConfig, type NumberRollOptions, useNumberRoll } from "./index";

function Roll({ value, ...options }: { value: number } & NumberRollOptions) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useNumberRoll(value, ref, options);
  return (
    <span
      ref={ref}
      data-testid="roll"
      style={
        { "--duration-tick": "600ms", "--ease-standard": "cubic-bezier(.2, 0, 0, 1)" } as never
      }
    >
      {Math.round(shown)}
    </span>
  );
}

const shown = () => Number(screen.getByTestId("roll").textContent);

/** Runs animation frames up to `ms` from the start of the roll. */
let now = 0;
let frames: FrameRequestCallback[] = [];
function advance(ms: number) {
  now += ms;
  act(() => {
    const due = frames;
    frames = [];
    for (const frame of due) frame(now);
  });
}

beforeEach(() => {
  now = 0;
  frames = [];
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("US-MOT-09 useNumberRoll", () => {
  it("shows the value on mount without rolling", () => {
    render(<Roll value={1284} />);
    expect(shown()).toBe(1284);
    expect(frames).toHaveLength(0);
  });

  it("rolls to a new value over --duration-tick with --ease-standard", () => {
    const { rerender } = render(<Roll value={1000} />);
    rerender(<Roll value={2000} />);
    expect(shown()).toBe(1000);
    advance(300);
    // Halfway through the time, the standard curve is well past halfway.
    expect(shown()).toBeGreaterThan(1500);
    expect(shown()).toBeLessThan(2000);
    advance(300);
    expect(shown()).toBe(2000);
    expect(frames).toHaveLength(0);
  });

  it("rolls from `from` on mount", () => {
    render(<Roll value={100} from={0} />);
    expect(shown()).toBe(0);
    advance(600);
    expect(shown()).toBe(100);
  });

  it("jumps straight to the value with reduced motion", () => {
    const { rerender } = render(<Roll value={1} reducedMotion="always" />);
    rerender(<Roll value={50} reducedMotion="always" />);
    expect(shown()).toBe(50);
    expect(frames).toHaveLength(0);
  });

  it("holds while paused and rolls on once it isn't", () => {
    const { rerender } = render(<Roll value={0} from={0} paused />);
    rerender(<Roll value={80} paused />);
    expect(shown()).toBe(0);
    expect(frames).toHaveLength(0);
    rerender(<Roll value={80} />);
    advance(600);
    expect(shown()).toBe(80);
  });

  it('jumps inside MotionConfig reducedMotion="always"', () => {
    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <Roll value={1} />
      </MotionConfig>,
    );
    rerender(
      <MotionConfig reducedMotion="always">
        <Roll value={9} />
      </MotionConfig>,
    );
    expect(shown()).toBe(9);
  });

  it("starts a new roll from the number on show when the value changes mid-roll", () => {
    const { rerender } = render(<Roll value={0} />);
    rerender(<Roll value={1000} />);
    advance(300);
    const midway = shown();
    rerender(<Roll value={0} />);
    expect(shown()).toBe(midway);
    advance(600);
    expect(shown()).toBe(0);
  });
});
