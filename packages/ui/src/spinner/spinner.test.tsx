import { act, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Spinner } from ".";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Shows a spinner while a load of `ms` runs, then the result. */
function Load({ ms }: { ms: number }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return loading ? <Spinner label="Loading members…" /> : <p>Members</p>;
}

describe("US-CMP-25 Spinner", () => {
  it("never appears when loading ends in under 300 ms", () => {
    const seen: boolean[] = [];
    render(<Load ms={250} />);
    for (let t = 0; t < 250; t += 10) {
      seen.push(screen.queryByRole("status") !== null);
      act(() => vi.advanceTimersByTime(10));
    }
    expect(seen.every((shown) => !shown)).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("Members")).toBeInTheDocument();
  });

  it("appears after 300 ms when loading takes longer", () => {
    render(<Load ms={2000} />);
    act(() => vi.advanceTimersByTime(299));
    expect(screen.queryByRole("status")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("status")).toHaveTextContent("Loading members…");
  });

  it("hides the label visually but keeps it for screen readers without showLabel", () => {
    render(<Spinner label="Loading members…" delay={0} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading members…");
    expect(screen.getByText("Loading members…")).toHaveClass("sr-only");
  });

  it("shows the label next to the spinner with showLabel", () => {
    render(<Spinner label="Loading members…" delay={0} showLabel />);
    expect(screen.getByText("Loading members…")).not.toHaveClass("sr-only");
  });

  it("marks its movement as essential and slows to a third with reduced motion", () => {
    render(<Spinner delay={0} />);
    const icon = screen.getByRole("status").querySelector("svg") as SVGElement;
    expect(icon).toHaveAttribute("data-motion-essential");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    const classes = icon.getAttribute("class") ?? "";
    expect(classes).toContain(
      "animate-[kolam-spin_calc(var(--duration-slower)*2)_linear_infinite]",
    );
    expect(classes).toContain(
      "motion-reduce:animate-[kolam-spin_calc(var(--duration-slower)*6)_linear_infinite]",
    );
  });

  it("is 14, 18 and 24 px at sm, md and lg", () => {
    const { rerender } = render(<Spinner delay={0} size="sm" />);
    const icon = () => screen.getByRole("status").querySelector("svg")?.getAttribute("class");
    expect(icon()).toMatch(/\bsize-3\.5\b/);
    rerender(<Spinner delay={0} size="md" />);
    expect(icon()).toMatch(/\bsize-4\.5\b/);
    rerender(<Spinner delay={0} size="lg" />);
    expect(icon()).toMatch(/\bsize-6\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Spinner delay={0} label="Loading members…" />
        <Spinner delay={0} label="Loading invoices…" showLabel />
      </>,
    );
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });
});
