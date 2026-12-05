import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  DateRangePicker,
  type DateRangePickerProps,
  implementations,
  parseRange,
  rangePresets,
} from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);
const cell = (name: string) => screen.getByRole("button", { name });
const nine = "Monday, 9 November 2026";
const fourteen = "Saturday, 14 November 2026";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

// Today is Saturday 14 November 2026. Only the date is faked, so user-event's timers still run.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 14, 10));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// Base UI only: under Radix the Base UI file is used, so the suite runs once.
describe.each(eachPrimitive(implementations))("US-CMP-32 DateRangePicker (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  function Report(props: Partial<DateRangePickerProps>) {
    return (
      <>
        <label htmlFor="period">Period</label>
        <DateRangePicker id="period" locale="en-GB" {...props} />
      </>
    );
  }
  const field = () => screen.getByRole("textbox", { name: "Period" });
  const openPopover = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    return screen.findByRole("dialog", { name: "Choose dates" });
  };
  const footer = (popup: HTMLElement) =>
    popup.querySelector("[data-slot=date-range-picker-summary]")?.textContent;

  it("sets the start with the first pick and the end with the second", async () => {
    const user = userEvent.setup();
    renderIn(<Report />);
    const popup = await openPopover(user);
    expect(screen.getByRole("grid", { name: "November 2026" })).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: "December 2026" })).toBeInTheDocument();
    await user.click(cell(nine));
    expect(cell(nine)).toHaveAttribute("data-range-start");
    expect(cell(fourteen)).not.toHaveAttribute("data-range-end");
    expect(footer(popup)).toBe("9 Nov · Pick the end date");
    await user.click(cell(fourteen));
    expect(cell(nine)).toHaveAttribute("data-range-start");
    expect(cell(fourteen)).toHaveAttribute("data-range-end");
  });

  it('shows "9 – 14 Nov · 6 days" in the footer', async () => {
    const user = userEvent.setup();
    renderIn(<Report />);
    const popup = await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    expect(footer(popup)).toBe("9 – 14 Nov · 6 days");
  });

  it('counts "5 nights" with count="nights"', async () => {
    const user = userEvent.setup();
    renderIn(<Report count="nights" />);
    const popup = await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    expect(footer(popup)).toBe("9 – 14 Nov · 5 nights");
  });

  it("extends the range by a day with Shift + Right on the end", async () => {
    const user = userEvent.setup();
    renderIn(<Report />);
    const popup = await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    expect(cell(fourteen)).toHaveFocus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(cell("Sunday, 15 November 2026")).toHaveAttribute("data-range-end");
    expect(cell("Sunday, 15 November 2026")).toHaveFocus();
    expect(footer(popup)).toBe("9 – 15 Nov · 7 days");
  });

  it("shows the range in the field after a preset and Apply", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Report presets={rangePresets(day("2026-11-14"))} onValueChange={onValueChange} />);
    await openPopover(user);
    for (const label of ["Last 7 days", "Last 30 days", "This quarter", "Custom"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    await user.click(screen.getByRole("button", { name: "Last 7 days" }));
    expect(screen.getByRole("button", { name: "Last 7 days" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // Nothing changes until Apply.
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(field()).toHaveValue("8 Nov – 14 Nov 2026");
    expect(onValueChange).toHaveBeenCalledWith({ from: day("2026-11-08"), to: day("2026-11-14") });

    await openPopover(user);
    await user.click(screen.getByRole("button", { name: "This quarter" }));
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(field()).toHaveValue("1 Oct – 31 Dec 2026"));
  });

  it('shows "9 Nov – 14 Nov 2026" after picking 9 and 14 Nov and Apply', async () => {
    const user = userEvent.setup();
    renderIn(<Report />);
    await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    await user.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(field()).toHaveValue("9 Nov – 14 Nov 2026"));
  });

  it("drops the picked range on Cancel", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Report onValueChange={onValueChange} />);
    await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(field()).toHaveValue("");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('says "End date is before the start" for a typed "14 Nov – 9 Nov 2026"', async () => {
    const user = userEvent.setup();
    renderIn(<Report />);
    await user.type(field(), "14 Nov – 9 Nov 2026");
    await user.tab();
    expect(screen.getByText("End date is before the start")).toBeInTheDocument();
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription("End date is before the start");
  });

  it("reads a typed range, the start taking the end's year", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Report onValueChange={onValueChange} />);
    await user.type(field(), "9 Nov – 14 Nov 2026");
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith({ from: day("2026-11-09"), to: day("2026-11-14") });
    expect(field()).toHaveValue("9 Nov – 14 Nov 2026");
  });

  it("refuses an end with a disabled day inside the span", async () => {
    const user = userEvent.setup();
    renderIn(<Report disabled={(date) => date.equals(day("2026-11-11"))} />);
    const popup = await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    expect(cell(fourteen)).not.toHaveAttribute("data-range-end");
    expect(cell(nine)).toHaveAttribute("data-range-start");
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
    expect(footer(popup)).toBe("That range includes days that aren't available. Pick another end.");
  });

  it("allows at most maxDays", async () => {
    const user = userEvent.setup();
    renderIn(<Report maxDays={7} />);
    await openPopover(user);
    await user.click(cell(nine));
    // 9 to 15 November is 7 days; the 16th would be the 8th.
    expect(cell("Sunday, 15 November 2026")).not.toHaveAttribute("aria-disabled");
    expect(cell("Monday, 16 November 2026")).toHaveAttribute("aria-disabled", "true");
    await user.click(cell("Monday, 16 November 2026"));
    expect(cell("Monday, 16 November 2026")).not.toHaveAttribute("data-range-end");
    await user.keyboard("{Escape}");
    await user.clear(field());
    await user.type(field(), "1 Nov – 14 Nov 2026");
    await user.tab();
    expect(screen.getByText("Pick 7 days or fewer")).toBeInTheDocument();
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Report presets={rangePresets(day("2026-11-14"))} />);
    expect((await axe(container)).violations).toEqual([]);
    await openPopover(user);
    await user.click(cell(nine));
    await user.click(cell(fourteen));
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});

describe("US-CMP-32 range helpers", () => {
  const options = { locale: "en-GB", today: day("2026-11-14") };

  it("reads typed ranges and checks their order", () => {
    expect(parseRange("09/11/2026 - 14/11/2026", options)).toEqual({
      range: { from: day("2026-11-09"), to: day("2026-11-14") },
    });
    expect(parseRange("28 Dec – 3 Jan 2027", options)).toEqual({
      error: "End date is before the start",
    });
    expect(parseRange("28 Dec 2026 to 3 Jan 2027", options)).toEqual({
      range: { from: day("2026-12-28"), to: day("2027-01-03") },
    });
    expect(parseRange("today", options)).toEqual({
      error: "Enter a range like 14 Nov – 19 Nov 2026",
    });
    expect(parseRange(" ", options)).toBeNull();
  });
});
