import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Calendar,
  type CalendarProps,
  type DateRange,
  dateFormatHint,
  parseDate,
  weekStartFor,
} from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);
const today = day("2026-11-12");
const cell = (name: string) => screen.getByRole("button", { name });
const header = () =>
  screen
    .getAllByRole("columnheader")
    .slice(0, 7)
    .map((th) => th.textContent)
    .join(" ");

afterEach(() => vi.restoreAllMocks());

// The calendar uses no primitive; the suite still runs under both, as the pickers that use it do.
describe.each(eachPrimitive({ "base-ui": Calendar, radix: Calendar }))(
  "US-CMP-31 Calendar (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    function Picker(props: Partial<CalendarProps>) {
      const [selected, setSelected] = useState<CalendarProps["selected"]>(props.selected);
      return (
        <Calendar
          locale="en-GB"
          today={today}
          defaultMonth={today}
          {...props}
          selected={selected}
          onSelect={(value) => {
            setSelected(value as CalendarProps["selected"]);
            props.onSelect?.(value);
          }}
        />
      );
    }

    it("moves focus by day and week with the arrows", async () => {
      const user = userEvent.setup();
      renderIn(<Picker />);
      cell("Thursday, 12 November 2026").focus();
      await user.keyboard("{ArrowRight}");
      expect(cell("Friday, 13 November 2026")).toHaveFocus();
      await user.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(cell("Wednesday, 11 November 2026")).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(cell("Wednesday, 18 November 2026")).toHaveFocus();
      await user.keyboard("{ArrowUp}{ArrowUp}");
      expect(cell("Wednesday, 4 November 2026")).toHaveFocus();
    });

    it("moves by month with Page Up and Page Down, showing that month", async () => {
      const user = userEvent.setup();
      renderIn(<Picker />);
      cell("Thursday, 12 November 2026").focus();
      await user.keyboard("{PageDown}");
      expect(cell("Saturday, 12 December 2026")).toHaveFocus();
      expect(screen.getByText("December 2026")).toBeInTheDocument();
      await user.keyboard("{PageUp}{PageUp}");
      expect(cell("Monday, 12 October 2026")).toHaveFocus();
      await user.keyboard("{Shift>}{PageDown}{/Shift}");
      expect(cell("Tuesday, 12 October 2027")).toHaveFocus();
    });

    it("moves to the ends of the week with Home and End", async () => {
      const user = userEvent.setup();
      renderIn(<Picker />);
      cell("Thursday, 12 November 2026").focus();
      await user.keyboard("{Home}");
      expect(cell("Monday, 9 November 2026")).toHaveFocus();
      await user.keyboard("{End}");
      expect(cell("Sunday, 15 November 2026")).toHaveFocus();
    });

    it("crosses into the next month with the arrows", async () => {
      const user = userEvent.setup();
      renderIn(<Picker />);
      cell("Thursday, 12 November 2026").focus();
      await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
      expect(cell("Thursday, 3 December 2026")).toHaveFocus();
      expect(screen.getByText("December 2026")).toBeInTheDocument();
    });

    it("keeps one day in the tab order and picks with Enter", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      renderIn(<Picker onSelect={onSelect} />);
      const grid = screen.getByRole("grid", { name: "November 2026" });
      const tabbable = within(grid)
        .getAllByRole("button")
        .filter((b) => b.tabIndex === 0);
      expect(tabbable).toHaveLength(1);
      cell("Thursday, 12 November 2026").focus();
      await user.keyboard("{ArrowRight}{Enter}");
      expect(onSelect).toHaveBeenLastCalledWith(day("2026-11-13"));
      expect(cell("Friday, 13 November 2026").closest("td")).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    it('reads "Mo Tu We Th Fr Sa Su" when the locale starts weeks on Monday', () => {
      renderIn(<Picker />);
      expect(screen.getByText("November 2026")).toBeInTheDocument();
      expect(header()).toBe("Mo Tu We Th Fr Sa Su");
      expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("abbr", "Monday");
    });

    it("takes the week start from the device's language", () => {
      vi.spyOn(navigator, "language", "get").mockReturnValue("en-GB");
      const { unmount } = renderIn(<Calendar today={today} defaultMonth={today} />);
      expect(header()).toBe("Mo Tu We Th Fr Sa Su");
      unmount();
      vi.spyOn(navigator, "language", "get").mockReturnValue("en-US");
      renderIn(<Calendar today={today} defaultMonth={today} />);
      expect(header()).toBe("Su Mo Tu We Th Fr Sa");
    });

    it("lets weekStartsOn override the locale", () => {
      const { unmount } = renderIn(<Picker weekStartsOn={0} />);
      expect(header()).toBe("Su Mo Tu We Th Fr Sa");
      unmount();
      renderIn(<Picker weekStartsOn={6} />);
      expect(header()).toBe("Sa Su Mo Tu We Th Fr");
    });

    it("rings today, strikes through disabled days and makes outside days faint", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const { container } = renderIn(
        <Picker onSelect={onSelect} disabled={(date) => date.day === 5 || date.day === 6} />,
      );
      const todayCell = cell("Thursday, 12 November 2026");
      expect(todayCell).toHaveAttribute("aria-current", "date");
      expect(todayCell.className).toContain("data-today:border");
      expect(todayCell.className).toContain("data-today:border-input");

      const off = cell("Thursday, 5 November 2026");
      expect(off).toHaveAttribute("aria-disabled", "true");
      expect(off.className).toContain("aria-disabled:line-through");
      await user.click(off);
      expect(onSelect).not.toHaveBeenCalled();

      // 26 to 31 October lead into November 2026, which starts on a Sunday.
      const outside = container.querySelectorAll("[data-day]");
      expect([...outside].map((o) => o.getAttribute("data-day"))).toEqual([
        "26",
        "27",
        "28",
        "29",
        "30",
        "31",
      ]);
      for (const o of outside) {
        expect(o.className).toContain("text-faint-foreground");
        expect(o.closest("td")).toHaveAttribute("aria-hidden", "true");
      }
    });

    it("picks a range: the first pick sets the start, the second the end", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      renderIn(<Picker mode="range" onSelect={onSelect} />);
      await user.click(cell("Monday, 9 November 2026"));
      expect(onSelect).toHaveBeenLastCalledWith({ from: day("2026-11-09") });
      await user.click(cell("Saturday, 14 November 2026"));
      expect(onSelect).toHaveBeenLastCalledWith({
        from: day("2026-11-09"),
        to: day("2026-11-14"),
      });
      expect(cell("Monday, 9 November 2026")).toHaveAttribute("data-range-start");
      expect(cell("Saturday, 14 November 2026")).toHaveAttribute("data-range-end");
      expect(cell("Wednesday, 11 November 2026")).toHaveAttribute("data-in-range");
      expect(cell("Wednesday, 11 November 2026").className).toContain("data-in-range:bg-range");
    });

    it("refuses a range end with a disabled day in between", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const onRangeRefused = vi.fn();
      renderIn(
        <Picker
          mode="range"
          onSelect={onSelect}
          onRangeRefused={onRangeRefused}
          disabled={(date) => date.equals(day("2026-11-11"))}
        />,
      );
      await user.click(cell("Monday, 9 November 2026"));
      await user.click(cell("Saturday, 14 November 2026"));
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onRangeRefused).toHaveBeenCalledWith(day("2026-11-14"));
      expect(cell("Saturday, 14 November 2026")).not.toHaveAttribute("data-range-end");
    });

    it("moves the end of a range with Shift and an arrow", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      renderIn(
        <Picker
          mode="range"
          onSelect={onSelect}
          selected={{ from: day("2026-11-09"), to: day("2026-11-14") }}
        />,
      );
      cell("Saturday, 14 November 2026").focus();
      await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
      expect(onSelect).toHaveBeenLastCalledWith({
        from: day("2026-11-09"),
        to: day("2026-11-15"),
      });
      expect(cell("Sunday, 15 November 2026")).toHaveFocus();
      expect(cell("Sunday, 15 November 2026")).toHaveAttribute("data-range-end");
    });

    it("toggles days in multiple mode", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      function Multiple() {
        const [dates, setDates] = useState<Temporal.PlainDate[]>([]);
        return (
          <Calendar
            locale="en-GB"
            today={today}
            mode="multiple"
            selectedDates={dates}
            onSelect={(value) => {
              setDates(value as Temporal.PlainDate[]);
              onSelect(value);
            }}
          />
        );
      }
      renderIn(<Multiple />);
      await user.click(cell("Tuesday, 3 November 2026"));
      await user.click(cell("Tuesday, 17 November 2026"));
      expect(onSelect).toHaveBeenLastCalledWith([day("2026-11-03"), day("2026-11-17")]);
      await user.click(cell("Tuesday, 3 November 2026"));
      expect(onSelect).toHaveBeenLastCalledWith([day("2026-11-17")]);
      expect(screen.getByRole("grid")).toHaveAttribute("aria-multiselectable", "true");
    });

    it("shows two months side by side, with the month buttons at the outer ends", async () => {
      const user = userEvent.setup();
      renderIn(<Picker months={2} />);
      expect(screen.getByRole("grid", { name: "November 2026" })).toBeInTheDocument();
      expect(screen.getByRole("grid", { name: "December 2026" })).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Previous month" })).toHaveLength(1);
      await user.click(screen.getByRole("button", { name: "Next month" }));
      expect(screen.getByRole("grid", { name: "December 2026" })).toBeInTheDocument();
      expect(screen.getByRole("grid", { name: "January 2027" })).toBeInTheDocument();
    });

    it("focuses the picked day on mount with autoFocus", () => {
      renderIn(<Picker autoFocus selected={day("2026-11-18")} />);
      expect(cell("Wednesday, 18 November 2026")).toHaveFocus();
    });

    it("keeps its own selection when it isn't controlled", async () => {
      const user = userEvent.setup();
      renderIn(<Calendar locale="en-GB" today={today} />);
      await user.click(cell("Wednesday, 18 November 2026"));
      expect(cell("Wednesday, 18 November 2026")).toHaveAttribute("data-selected");
    });

    it("has no axe violations", async () => {
      const range: DateRange = { from: day("2026-11-09"), to: day("2026-11-14") };
      const { container } = renderIn(
        <>
          <Picker aria-label="Single" disabled={(date) => date.day === 5} />
          <Picker aria-label="Range" mode="range" months={2} selected={range} />
        </>,
      );
      await act(async () => {});
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);

describe("US-CMP-31 date helpers", () => {
  const options = { locale: "en-GB", today: day("2026-11-17") };

  it("reads typed dates in the locale's order, with month names and relative words", () => {
    for (const text of ["18/11/2026", "18 Nov 2026", "tomorrow", "2026-11-18", "November 18"]) {
      expect(parseDate(text, options), text).toEqual({ date: day("2026-11-18") });
    }
    expect(parseDate("11/18/2026", { ...options, locale: "en-US" })).toEqual({
      date: day("2026-11-18"),
    });
    expect(parseDate("morgen", { ...options, locale: "de-DE" })).toEqual({
      date: day("2026-11-18"),
    });
    expect(parseDate("", options)).toBeNull();
  });

  it("says what is wrong with a date that doesn't exist", () => {
    expect(parseDate("31/02/2026", options)).toEqual({ error: "February has 28 days in 2026" });
    expect(parseDate("29/02/2028", options)).toEqual({ date: day("2028-02-29") });
    expect(parseDate("12/13/2026", options)).toEqual({ error: "Months go from 1 to 12" });
    expect(parseDate("soon", options)).toEqual({ error: "Enter a date like DD/MM/YYYY" });
  });

  it("knows each locale's format and first day of the week", () => {
    expect(dateFormatHint("en-GB")).toBe("DD/MM/YYYY");
    expect(dateFormatHint("en-US")).toBe("MM/DD/YYYY");
    expect(dateFormatHint("de-DE")).toBe("DD.MM.YYYY");
    expect(weekStartFor("en-GB")).toBe(1);
    expect(weekStartFor("en-US")).toBe(0);
    expect(weekStartFor("ar-EG")).toBe(6);
  });
});
