import { primitiveNames } from "@internal/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Maintenance01, type Maintenance01Props } from "../blocks/maintenance-01/maintenance-01";
import { lumen } from "../blocks/maintenance-01/sample-data";
import { timeLeft, windowText } from "../blocks/maintenance-01/window";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const { start, end } = lumen;
const minute = 60_000;

/** Puts the viewer in a time zone. */
function viewFrom(timeZone: string) {
  const real = Intl.DateTimeFormat.prototype.resolvedOptions;
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockImplementation(function (
    this: Intl.DateTimeFormat,
  ) {
    return { ...real.call(this), timeZone };
  });
}

beforeEach(() => {
  vi.useFakeTimers({
    now: Date.parse(lumen.now),
    toFake: ["Date", "setTimeout", "clearTimeout"],
  });
  viewFrom("Asia/Kolkata");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe.each(primitiveNames)("US-BLK-39 Maintenance notice (%s)", (name) => {
  const notice = (props: Maintenance01Props = {}) => (
    <PrimitivesProvider value={name}>
      <Maintenance01 {...props} />
    </PrimitivesProvider>
  );
  const tiles = () => screen.queryByRole("timer")?.textContent;
  const badge = () => document.querySelector("[data-slot=badge]")?.textContent;

  it("says what, when and what still works", () => {
    render(notice());
    expect(badge()).toBe("Scheduled");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "We’re upgrading the database",
    );
    expect(
      screen.getByText(
        "Lumen will be read-only on Sunday, 6 Dec, from 1:00 to 2:00 AM IST. Dashboards stay visible.",
      ),
    ).toBeVisible();
  });

  it("counts down every minute, quietly, and reads it on focus", () => {
    render(notice({ start, end }));
    expect(tiles()).toBe("5days22hours49min");
    const timer = screen.getByRole("timer", { name: "Starts in 5 days, 22 hours, 49 minutes" });
    expect(timer).toHaveAttribute("aria-live", "off");
    expect(timer).toHaveAttribute("tabindex", "0");
    act(() => vi.advanceTimersByTime(minute - 1));
    expect(tiles()).toBe("5days22hours49min");
    act(() => vi.advanceTimersByTime(1));
    expect(tiles()).toBe("5days22hours48min");
    act(() => vi.advanceTimersByTime(49 * minute));
    expect(tiles()).toBe("5days21hours59min");
  });

  it("runs on from the moment it is given, whatever the clock says", () => {
    vi.setSystemTime(Date.parse("2031-01-01T00:00:00Z"));
    render(notice({ now: lumen.now }));
    expect(tiles()).toBe("5days22hours49min");
    act(() => vi.advanceTimersByTime(minute));
    expect(tiles()).toBe("5days22hours48min");
  });

  it("shows the times where the viewer is", () => {
    vi.restoreAllMocks();
    viewFrom("America/New_York");
    render(notice());
    expect(screen.getByText(/Saturday, 5 Dec, from 2:30 to 3:30 PM EST/)).toBeVisible();
  });

  it("takes an email once", () => {
    const onSubscribe = vi.fn();
    render(notice({ onSubscribe }));
    fireEvent.click(screen.getByRole("button", { name: "Email me when it’s done" }));
    expect(onSubscribe).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "We’ll email you" })).toBeDisabled();
  });

  it("is in progress once the start passes, without a countdown", () => {
    render(notice({ start, end, now: new Date(Date.parse(start) - minute).toISOString() }));
    expect(tiles()).toBe("0days0hours1min");
    act(() => vi.advanceTimersByTime(minute));
    expect(badge()).toBe("In progress");
    expect(screen.queryByRole("timer")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("renders the same on any server, and has no accessibility problems", async () => {
    expect(renderToString(notice())).toContain("1:00 to 2:00 AM IST");
    expect(renderToString(notice({ start, end }))).toContain("7:30 to 8:30 PM UTC");
    const { container } = render(notice());
    vi.useRealTimers();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-39 Its times and files", () => {
  it("names both halves of the day, and both days, when they differ", () => {
    const text = (from: string, to: string, zone: string) => windowText(from, to, zone);
    expect(text("2026-12-06T11:00:00Z", "2026-12-06T13:30:00Z", "UTC")).toBe(
      "Sunday, 6 Dec, from 11:00 AM to 1:30 PM UTC",
    );
    expect(text("2026-12-05T23:00:00Z", "2026-12-06T00:30:00Z", "UTC")).toBe(
      "Saturday, 5 Dec, from 11:00 PM to Sunday, 6 Dec, 12:30 AM UTC",
    );
    expect(text(start, end, "Europe/Paris")).toBe("Saturday, 5 Dec, from 8:30 to 9:30 PM CET");
    expect(text(start, end, "Asia/Tokyo")).toBe("Sunday, 6 Dec, from 4:30 to 5:30 AM GMT+9");
  });

  it("rounds the minutes up, and ends at the start itself", () => {
    const at = Date.parse(start);
    expect(timeLeft(start, at - 1)).toMatchObject({ days: 0, hours: 0, minutes: 1, next: 1 });
    expect(timeLeft(start, at - minute)).toMatchObject({ minutes: 1, next: minute });
    expect(timeLeft(start, at)).toBeUndefined();
  });

  it("lists the components and packages its files import", () =>
    expectUsesMatchImports("maintenance-01", ["maintenance-01.tsx"], ["temporal-polyfill"]));
});
