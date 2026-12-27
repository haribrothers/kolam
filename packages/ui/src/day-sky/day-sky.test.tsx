import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { DaySky } from ".";
import { daySkyPresets } from "./presets";
import { dayAt } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-59 DaySky", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <DaySky data-testid="box">
        <h2>Up before the sun</h2>
      </DaySky>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");

    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Up before the sun" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<DaySky data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<DaySky data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(daySkyPresets)).toEqual([
      "village-morning",
      "sea-breeze",
      "summer-haze",
      "temple-clock",
    ]);
    expect(Object.values(daySkyPresets)[0]).toEqual({});
  });

  const layer = () => screen.getByTestId("box").querySelector<HTMLElement>("[aria-hidden=true]");

  it("runs from dawn to day to dusk over 60 s, in theme colours", () => {
    const { rerender } = render(<DaySky data-testid="box" />);
    expect(layer()?.style.getPropertyValue("--k-cycle")).toBe("60s");
    const ways = [...(layer()?.children ?? [])].map((part) =>
      (part as HTMLElement).style.getPropertyValue("--k-way"),
    );
    expect(ways.slice(0, 4)).toEqual([
      "kolam-sky-night",
      "kolam-sky-dawn",
      "kolam-sky-day",
      "kolam-sky-dusk",
    ]);
    expect(layer()?.children[1]?.getAttribute("style")).toContain("var(--accent)");
    rerender(<DaySky data-testid="box" cycle={5} />);
    expect(layer()?.style.getPropertyValue("--k-cycle")).toBe("20s");
  });

  it('follows the visitor\'s clock with follow="clock", reading it once a minute', () => {
    vi.useFakeTimers({ now: new Date(2026, 5, 1, 12, 30) });
    render(<DaySky data-testid="box" follow="clock" />);
    const at = () => Number(layer()?.style.getPropertyValue("--k-at"));
    expect(screen.getByTestId("box")).toHaveAttribute("data-held");
    expect(at()).toBeCloseTo(0.48, 2);
    const read = vi.spyOn(Date.prototype, "getHours");
    act(() => void vi.advanceTimersByTime(180_000));
    expect(read).toHaveBeenCalledTimes(3);
    expect(at()).toBeGreaterThan(0.48);
    vi.useRealTimers();
  });

  it("puts each hour at its place in the day", () => {
    const hour = (hours: number) => dayAt(new Date(2026, 5, 1, hours, 30));
    expect(hour(6)).toBeCloseTo(0.14);
    expect(hour(18)).toBeCloseTo(0.8);
    expect(hour(23)).toBeGreaterThan(0.95);
  });

  it("holds its moment with reduced motion: the visitor's own, or dawn", () => {
    systemReduces(true);
    const { unmount } = render(<DaySky data-testid="box" />);
    expect(layer()?.style.getPropertyValue("--k-at")).toBe("0.1500");
    // The sun and the clouds stand at their places, with nothing left to move them.
    const sun = layer()?.children[4] as HTMLElement;
    expect(sun.style.getPropertyValue("--k-rest")).toBe("translateX(17.22cqw)");
    expect(sun).toHaveClass("group-data-still/day-sky:animate-none", "motion-reduce:animate-none");
    expect(layer()?.children[0]).toHaveClass(
      "group-data-still/day-sky:[animation-play-state:paused]",
    );
    unmount();
    vi.useFakeTimers({ now: new Date(2026, 5, 1, 18, 30) });
    render(<DaySky data-testid="box" follow="clock" />);
    expect(layer()?.style.getPropertyValue("--k-at")).toBe("0.8000");
    vi.useRealTimers();
  });
});
