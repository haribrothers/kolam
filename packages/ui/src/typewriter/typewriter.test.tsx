import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { Typewriter } from ".";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

function Line({ text = "npx" }: { text?: string }) {
  return (
    <div style={{ "--duration-fast": "120ms" } as never}>
      <Typewriter as="h2" text={text} data-testid="line" />
    </div>
  );
}

const line = () => screen.getByTestId("line");
const typed = () => line().querySelector("[aria-hidden=true]")?.textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("US-MOT-09 Typewriter", () => {
  it("has the full text as its accessible name from the start", async () => {
    vi.useRealTimers();
    const { container } = render(<Line />);
    expect(screen.getByRole("heading", { level: 2, name: "npx" })).toBeInTheDocument();
    expect(typed()).toBe("");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("types one character per --duration-fast, with a caret", () => {
    render(<Line />);
    act(() => observeScreen.show(line()));
    expect(typed()).toBe("");
    wait(120);
    expect(typed()).toBe("n");
    wait(120);
    expect(typed()).toBe("np");
    wait(120);
    expect(typed()).toBe("npx");
    wait(1000);
    expect(typed()).toBe("npx");
    const caret = line().querySelector("[aria-hidden=true] > span");
    expect(caret?.className).toContain(
      "animate-[kolam-caret_var(--duration-loop)_step-end_infinite]",
    );
    expect(caret?.className).toContain("bg-accent");
  });

  it("types at twice the time per character when slow, and half when fast", () => {
    const at = (speed: "slow" | "fast") => (
      <div style={{ "--duration-fast": "120ms" } as never}>
        <Typewriter text="npx" speed={speed} data-testid="line" />
      </div>
    );
    const { unmount } = render(at("slow"));
    act(() => observeScreen.show(line()));
    wait(120);
    expect(typed()).toBe("");
    wait(120);
    expect(typed()).toBe("n");
    unmount();
    render(at("fast"));
    act(() => observeScreen.show(line()));
    wait(60);
    expect(typed()).toBe("n");
    wait(60);
    expect(typed()).toBe("np");
  });

  it("leaves the caret out with caret={false}", () => {
    render(<Typewriter text="npx" caret={false} data-testid="line" />);
    expect(line().querySelector("[aria-hidden=true] > span")).toBeNull();
    render(<Typewriter text="npx" data-testid="other" />);
    expect(screen.getByTestId("other").querySelector("[aria-hidden=true] > span")).not.toBeNull();
  });

  it("waits while off screen or in a hidden tab", () => {
    render(<Line />);
    wait(500);
    expect(typed()).toBe("");
    act(() => observeScreen.show(line()));
    wait(120);
    expect(typed()).toBe("n");
    act(() => observeScreen.hideTab());
    wait(500);
    expect(typed()).toBe("n");
    expect(line()).toHaveAttribute("data-paused");
  });

  it("starts again when the text changes", () => {
    const { rerender } = render(<Line text="npx" />);
    act(() => observeScreen.show(line()));
    for (const _ of "npx") wait(120);
    expect(typed()).toBe("npx");
    rerender(<Line text="pnpm" />);
    expect(typed()).toBe("");
    wait(120);
    expect(typed()).toBe("p");
  });

  it("shows the full text at once with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<Line />);
    expect(typed()).toBe("npx");
    expect(line()).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <Line />
      </MotionConfig>,
    );
    expect(typed()).toBe("npx");
  });
});
