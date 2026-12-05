import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { DatePicker, type DatePickerProps, datePresets, implementations } from ".";

const day = (iso: string) => Temporal.PlainDate.from(iso);

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

// Today is Tuesday 17 November 2026. Only the date is faked, so user-event's timers still run.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 17, 10));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe.each(eachPrimitive(implementations))("US-CMP-31 DatePicker (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  function Booking(props: Partial<DatePickerProps>) {
    return (
      <>
        <label htmlFor="check-in">Check-in</label>
        <DatePicker id="check-in" locale="en-GB" {...props} />
        <button type="button">Next</button>
      </>
    );
  }
  const field = () => screen.getByRole("textbox", { name: "Check-in" });

  it('shows the format hint "DD/MM/YYYY" for the locale when empty', () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("en-GB");
    const { unmount } = renderIn(<Booking locale={undefined} />);
    expect(field()).toHaveAttribute("placeholder", "DD/MM/YYYY");
    expect(field()).toHaveValue("");
    unmount();
    renderIn(<Booking locale="en-US" />);
    expect(field()).toHaveAttribute("placeholder", "MM/DD/YYYY");
  });

  for (const typed of ["18/11/2026", "18 Nov 2026", "tomorrow"]) {
    it(`reads "${typed}" as 18 Nov 2026 when the field loses focus`, async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<Booking onValueChange={onValueChange} />);
      await user.type(field(), typed);
      await user.tab();
      expect(field()).toHaveValue("18 Nov 2026");
      expect(onValueChange).toHaveBeenCalledWith(day("2026-11-18"));
    });
  }

  it('says "February has 28 days in 2026" for 31/02/2026', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Booking onValueChange={onValueChange} />);
    await user.type(field(), "31/02/2026");
    await user.tab();
    expect(screen.getByText("February has 28 days in 2026")).toBeInTheDocument();
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription("February has 28 days in 2026");
    expect(field()).toHaveValue("31/02/2026");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("refuses a disabled date typed in", async () => {
    const user = userEvent.setup();
    renderIn(<Booking disabled={(date) => date.dayOfWeek === 7} />);
    await user.type(field(), "22/11/2026");
    await user.tab();
    expect(screen.getByText("22 Nov 2026 isn't available. Pick another date.")).toBeInTheDocument();
  });

  for (const key of ["{ArrowDown}", "{Alt>}{ArrowDown}{/Alt}"]) {
    it(`opens the calendar with ${key.includes("Alt") ? "Alt + Down" : "Down"}; Esc closes it and keeps the typed text`, async () => {
      const user = userEvent.setup();
      renderIn(<Booking />);
      await user.type(field(), "18/11/2026");
      await user.keyboard(key);
      const popup = await screen.findByRole("dialog", { name: "Choose date" });
      // Focus moves to the typed day in the calendar.
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Wednesday, 18 November 2026" })).toHaveFocus(),
      );
      expect(popup).toBeInTheDocument();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(field()).toHaveValue("18/11/2026");
      await waitFor(() => expect(field()).toHaveFocus());
    });
  }

  it("picks a day in the calendar and closes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Booking onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await screen.findByRole("dialog", { name: "Choose date" });
    // Today has the ring and the focus.
    const today = screen.getByRole("button", { name: "Tuesday, 17 November 2026" });
    expect(today).toHaveAttribute("aria-current", "date");
    await waitFor(() => expect(today).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Friday, 20 November 2026" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(field()).toHaveValue("20 Nov 2026");
    expect(onValueChange).toHaveBeenCalledWith(day("2026-11-20"));
  });

  it('sets 23 Nov 2026 from "Next Monday" on Tuesday 17 Nov 2026', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(
      <Booking presets={datePresets(Temporal.Now.plainDateISO())} onValueChange={onValueChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const presets = await screen.findByRole("group", { name: "Presets" });
    expect([...presets.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Today",
      "Tomorrow",
      "Next Monday",
      "In 2 weeks",
    ]);
    await user.click(screen.getByRole("button", { name: "Next Monday" }));
    expect(onValueChange).toHaveBeenCalledWith(day("2026-11-23"));
    expect(field()).toHaveValue("23 Nov 2026");
  });

  it("clears the value when the field is emptied", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Booking defaultValue={day("2026-11-18")} onValueChange={onValueChange} />);
    expect(field()).toHaveValue("18 Nov 2026");
    await user.clear(field());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("follows a controlled value and submits it as an ISO date", () => {
    const { container, rerender } = renderIn(<Booking value={day("2026-11-18")} name="checkIn" />);
    expect(field()).toHaveValue("18 Nov 2026");
    expect(container.querySelector("input[name=checkIn]")).toHaveValue("2026-11-18");
    rerender(
      <PrimitivesProvider value={primitive}>
        <Booking value={day("2026-12-01")} name="checkIn" />
      </PrimitivesProvider>,
    );
    expect(field()).toHaveValue("1 Dec 2026");
  });

  it("has a button-only variant named by its label and date", async () => {
    const user = userEvent.setup();
    renderIn(
      <>
        <span id="due">Due date</span>
        <DatePicker variant="button" locale="en-GB" aria-labelledby="due" />
      </>,
    );
    const trigger = screen.getByRole("button", { name: "Due date Pick a date" });
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "Friday, 20 November 2026" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Due date 20 Nov 2026" })).toBeInTheDocument();
  });

  it("has no axe violations, closed, invalid and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Booking presets={datePresets(day("2026-11-17"))} />);
    expect((await axe(container)).violations).toEqual([]);
    await user.type(field(), "31/02/2026");
    await user.tab();
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await screen.findByRole("dialog");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
