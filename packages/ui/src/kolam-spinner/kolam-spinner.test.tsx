import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { kolamPatterns } from "../../system/kolam";
import { observeScreen, systemReduces } from "../../test/effects";
import { KolamSpinner } from ".";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  observeScreen.reset();
});

/** Shows a spinner while a load of `ms` runs, then the result. */
function Load({ ms }: { ms: number }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return loading ? <KolamSpinner label="Publishing theme" /> : <p>Theme published</p>;
}

const spinner = () => screen.getByRole("status");
const run = () => spinner().querySelector("path[pathLength]") as SVGPathElement;

describe("US-MOT-12 KolamSpinner", () => {
  it("is a status region that says Loading, its drawing hidden from screen readers", async () => {
    vi.useRealTimers();
    const { container } = render(<KolamSpinner delay={0} />);
    expect(spinner()).toHaveTextContent("Loading");
    expect(screen.getByText("Loading")).toHaveClass("sr-only");
    expect(spinner().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("traces a kolam loop round its five pulli dots", () => {
    render(<KolamSpinner delay={0} />);
    expect(spinner().querySelectorAll("circle")).toHaveLength(5);
    expect(run().getAttribute("d")).toBe(kolamPatterns.lotus.line);
    // One continuous line, so its running segment draws at every point of a lap.
    expect(run().getAttribute("d")?.match(/M/g)).toHaveLength(1);
    const classes = run().getAttribute("class") ?? "";
    expect(classes).toContain("[stroke-dasharray:0.18_0.82]");
    expect(classes).toContain("animate-[kolam-spinner-run_var(--duration-loop)_linear_infinite]");
    expect(document.querySelector("style")?.textContent).toContain(
      "@keyframes kolam-spinner-run{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}",
    );
  });

  it("never appears when loading ends in under 300 ms", () => {
    const drawn: boolean[] = [];
    render(<Load ms={250} />);
    for (let t = 0; t < 250; t += 10) {
      drawn.push(document.querySelector("[data-slot=kolam-spinner] svg") !== null);
      act(() => vi.advanceTimersByTime(10));
    }
    expect(drawn.every((shown) => !shown)).toBe(true);
    expect(document.querySelector("[data-slot=kolam-spinner]")).toBeNull();
    expect(screen.getByText("Theme published")).toBeInTheDocument();
  });

  it("appears and says its label after 300 ms when loading takes longer", () => {
    render(<Load ms={2000} />);
    act(() => vi.advanceTimersByTime(299));
    // The status region waits empty, so nothing is shown or announced yet.
    expect(spinner()).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(1));
    expect(spinner()).toHaveTextContent("Publishing theme");
    expect(spinner().querySelector("svg")).not.toBeNull();
  });

  it("is 24, 40 and 64 px square, 40 by default, and keeps its size while it waits", () => {
    const { rerender } = render(<KolamSpinner />);
    expect(spinner().className).toMatch(/\bsize-10\b/);
    rerender(<KolamSpinner size={24} />);
    expect(spinner().className).toMatch(/\bsize-6\b/);
    rerender(<KolamSpinner size={64} />);
    expect(spinner().className).toMatch(/\bsize-16\b/);
  });

  it("runs in the accent colour, or the theme colour it is given", () => {
    const { rerender } = render(<KolamSpinner delay={0} />);
    expect(spinner().style.getPropertyValue("--k-line")).toBe("var(--accent)");
    rerender(<KolamSpinner delay={0} color="chart-2" />);
    expect(spinner().style.getPropertyValue("--k-line")).toBe("var(--chart-2, var(--accent))");
    expect(run().getAttribute("class")).toContain("stroke-(--k-line)");
  });

  it("is essential motion: with reduced motion it keeps turning at a third of its speed", () => {
    render(<KolamSpinner delay={0} />);
    expect(spinner()).toHaveAttribute("data-motion-essential");
    expect(spinner()).not.toHaveAttribute("data-slow");
    const classes = run().getAttribute("class") ?? "";
    expect(classes).toContain(
      "group-data-slow/kolam-spinner:[animation-duration:calc(var(--duration-loop)*3)]",
    );
    expect(classes).toContain("motion-reduce:[animation-duration:calc(var(--duration-loop)*3)]");
    // It never stops for reduced motion.
    expect(classes).not.toContain("animate-none");
  });

  it("turns slower with reduced motion from the system or MotionConfig, never still", () => {
    systemReduces(true);
    const { unmount } = render(<KolamSpinner delay={0} />);
    expect(spinner()).toHaveAttribute("data-slow", "");
    expect(spinner()).not.toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <KolamSpinner delay={0} />
      </MotionConfig>,
    );
    expect(spinner()).toHaveAttribute("data-slow", "");
  });

  it("stops off screen and in a hidden tab", () => {
    render(<KolamSpinner delay={0} />);
    expect(spinner()).toHaveAttribute("data-paused", "");
    act(() => observeScreen.show(spinner()));
    expect(spinner()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(spinner()).toHaveAttribute("data-paused", "");
    expect(run().getAttribute("class")).toContain(
      "group-data-paused/kolam-spinner:[animation-play-state:paused]",
    );
  });
});
