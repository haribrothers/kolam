import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen } from "../../test/effects";
import { PulliLoader } from ".";

afterEach(() => {
  observeScreen.reset();
  vi.useRealTimers();
});

const loader = () => screen.getByRole("status");
const lit = () => [...loader().querySelectorAll<HTMLElement>("[style*='--k-at']")];

describe("US-MOT-62 PulliLoader", () => {
  it("is a status named Loading, with five dots in a row that brighten to the accent", async () => {
    const { container } = render(<PulliLoader delay={0} />);
    expect(loader()).toHaveTextContent("Loading");
    expect(loader()).toHaveAttribute("data-layout", "row");
    expect(lit()).toHaveLength(5);
    expect(loader().style.getPropertyValue("--k-rest")).toBe("var(--faint-foreground)");
    expect(loader().style.getPropertyValue("--k-line")).toBe("var(--accent)");
    expect(lit()[0]?.className).toContain("animate-[pulli-loader-wave_var(--duration-loop)");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("runs the wave along the row, each dot later than the one before", () => {
    render(<PulliLoader delay={0} />);
    const at = lit().map((dot) => Number(dot.style.getPropertyValue("--k-at")));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at[0]).toBe(0);
    expect(at.at(-1)).toBeGreaterThan(0);
  });

  it("lays a grid of dots a side, crossed corner to corner, and keeps 3 to 9", () => {
    const { rerender } = render(<PulliLoader delay={0} layout="grid" dots={3} />);
    expect(lit()).toHaveLength(9);
    const at = lit().map((dot) => Number(dot.style.getPropertyValue("--k-at")));
    expect(at[0]).toBe(0);
    expect(at[8]).toBeGreaterThan(at[4] as number);
    expect(at[2]).toBe(at[6]);
    rerender(<PulliLoader delay={0} dots={20} />);
    expect(lit()).toHaveLength(9);
    rerender(<PulliLoader delay={0} dots={1} />);
    expect(lit()).toHaveLength(3);
  });

  it("never shows or speaks for work that ends within 300 ms", () => {
    vi.useFakeTimers();
    const { unmount } = render(<PulliLoader />);
    expect(loader()).toHaveTextContent("");
    act(() => vi.advanceTimersByTime(299));
    expect(loader()).not.toHaveAttribute("data-shown");
    act(() => vi.advanceTimersByTime(1));
    expect(loader()).toHaveTextContent("Loading");
    unmount();
  });

  it("keeps the wave at one third of its speed with reduced motion, as essential motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <PulliLoader delay={0} />
      </MotionConfig>,
    );
    expect(loader()).toHaveAttribute("data-slow", "");
    expect(loader()).toHaveAttribute("data-motion-essential", "");
    expect(lit()[0]?.className).toContain(
      "group-data-slow/pulli-loader:[animation-duration:calc(var(--duration-loop)*3)]",
    );
  });

  it("stops while off screen or in a hidden tab", () => {
    render(<PulliLoader delay={0} />);
    expect(loader()).toHaveAttribute("data-paused", "");
    act(() => observeScreen.show(loader()));
    expect(loader()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(loader()).toHaveAttribute("data-paused", "");
  });
});
