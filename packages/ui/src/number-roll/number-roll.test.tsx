import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { NumberRoll } from ".";

const tokens = { "--duration-tick": "600ms", "--ease-standard": "cubic-bezier(.2, 0, 0, 1)" };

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
  observeScreen.reset();
});

function Roll({ value }: { value: number }) {
  return (
    <div style={tokens as never}>
      <NumberRoll value={value} locale="en-US" data-testid="roll" />
    </div>
  );
}

const roll = () => screen.getByTestId("roll");
const rolling = () => roll().querySelector("[aria-hidden=true]")?.textContent;
const announced = () => roll().querySelector("[aria-live=polite]")?.textContent;

describe("US-MOT-09 NumberRoll", () => {
  it("shows the number in tabular figures and passes axe", async () => {
    const { container } = render(<Roll value={1284} />);
    expect(rolling()).toBe("1,284");
    expect(roll().className).toContain("tabular-nums");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("rolls to a new value over 600 ms; screen readers hear only the final number, once", () => {
    const { rerender } = render(<Roll value={1284} />);
    act(() => observeScreen.show(roll()));
    rerender(<Roll value={1296} />);
    // The live region changes once, straight to the final number.
    expect(announced()).toBe("1,296");
    advance(300);
    expect(rolling()).not.toBe("1,296");
    expect(announced()).toBe("1,296");
    advance(300);
    expect(rolling()).toBe("1,296");
    expect(roll().querySelector("[aria-live]")).toHaveAttribute("aria-atomic", "true");
  });

  it('writes short forms such as 1.3K with format="compact", in the reading and the live region', () => {
    render(<NumberRoll value={1284} format="compact" locale="en-US" data-testid="roll" />);
    expect(rolling()).toBe("1.3K");
    expect(announced()).toBe("1.3K");
  });

  it("still takes Intl.NumberFormat options as its format", () => {
    render(
      <NumberRoll value={0.25} format={{ style: "percent" }} locale="en-US" data-testid="roll" />,
    );
    expect(rolling()).toBe("25%");
  });

  it("writes the number in its locale", () => {
    render(<NumberRoll value={1284} locale="de-DE" data-testid="roll" />);
    expect(rolling()).toBe("1.284");
  });

  it("waits while off screen, then rolls on", () => {
    const { rerender } = render(<Roll value={10} />);
    rerender(<Roll value={20} />);
    expect(rolling()).toBe("10");
    expect(frames).toHaveLength(0);
    act(() => observeScreen.show(roll()));
    advance(600);
    expect(rolling()).toBe("20");
  });

  it("jumps straight to the value with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { rerender, unmount } = render(<Roll value={10} />);
    act(() => observeScreen.show(roll()));
    rerender(<Roll value={20} />);
    expect(rolling()).toBe("20");
    unmount();
    systemReduces(false);
    const inConfig = (value: number) => (
      <MotionConfig reducedMotion="always">
        <Roll value={value} />
      </MotionConfig>
    );
    const again = render(inConfig(10));
    act(() => observeScreen.show(roll()));
    again.rerender(inConfig(30));
    expect(rolling()).toBe("30");
    expect(frames).toHaveLength(0);
  });
});
