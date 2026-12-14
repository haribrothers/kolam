import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { NumberTicker } from ".";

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

function Ticker({ value }: { value: number }) {
  return (
    <div style={tokens as never}>
      <NumberTicker value={value} locale="en-US" data-testid="ticker" />
    </div>
  );
}

const ticker = () => screen.getByTestId("ticker");
const rolling = () => ticker().querySelector("[aria-hidden=true]")?.textContent;
const announced = () => ticker().querySelector("[aria-live=polite]")?.textContent;

describe("US-MOT-09 NumberTicker", () => {
  it("shows the number in tabular figures and passes axe", async () => {
    const { container } = render(<Ticker value={1284} />);
    expect(rolling()).toBe("1,284");
    expect(ticker().className).toContain("tabular-nums");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("rolls to a new value over 600 ms; screen readers hear only the final number, once", () => {
    const { rerender } = render(<Ticker value={1284} />);
    act(() => observeScreen.show(ticker()));
    rerender(<Ticker value={1296} />);
    // The live region changes once, straight to the final number.
    expect(announced()).toBe("1,296");
    advance(300);
    expect(rolling()).not.toBe("1,296");
    expect(announced()).toBe("1,296");
    advance(300);
    expect(rolling()).toBe("1,296");
    expect(ticker().querySelector("[aria-live]")).toHaveAttribute("aria-atomic", "true");
  });

  it('writes short forms such as 1.3K with format="compact", in the reading and the live region', () => {
    render(<NumberTicker value={1284} format="compact" locale="en-US" data-testid="ticker" />);
    expect(rolling()).toBe("1.3K");
    expect(announced()).toBe("1.3K");
  });

  it("still takes Intl.NumberFormat options as its format", () => {
    render(
      <NumberTicker
        value={0.25}
        format={{ style: "percent" }}
        locale="en-US"
        data-testid="ticker"
      />,
    );
    expect(rolling()).toBe("25%");
  });

  it("writes the number in its locale", () => {
    render(<NumberTicker value={1284} locale="de-DE" data-testid="ticker" />);
    expect(rolling()).toBe("1.284");
  });

  it("waits while off screen, then rolls on", () => {
    const { rerender } = render(<Ticker value={10} />);
    rerender(<Ticker value={20} />);
    expect(rolling()).toBe("10");
    expect(frames).toHaveLength(0);
    act(() => observeScreen.show(ticker()));
    advance(600);
    expect(rolling()).toBe("20");
  });

  it("jumps straight to the value with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { rerender, unmount } = render(<Ticker value={10} />);
    act(() => observeScreen.show(ticker()));
    rerender(<Ticker value={20} />);
    expect(rolling()).toBe("20");
    unmount();
    systemReduces(false);
    const inConfig = (value: number) => (
      <MotionConfig reducedMotion="always">
        <Ticker value={value} />
      </MotionConfig>
    );
    const again = render(inConfig(10));
    act(() => observeScreen.show(ticker()));
    again.rerender(inConfig(30));
    expect(rolling()).toBe("30");
    expect(frames).toHaveLength(0);
  });
});
