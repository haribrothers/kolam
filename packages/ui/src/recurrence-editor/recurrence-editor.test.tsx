import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { RecurrenceEditor } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

// Monday 30 November 2026.
const start = Temporal.PlainDate.from("2026-11-30");
const summary = () =>
  document.querySelector("[data-slot=recurrence-editor-summary]")?.textContent ?? "";
const sentence = () =>
  document.querySelector("[data-slot=recurrence-editor-sentence]")?.textContent ?? "";

// RecurrenceEditor has no primitive of its own; its controls are the installed components.
describe.each(eachPrimitive({ "base-ui": RecurrenceEditor, radix: RecurrenceEditor }))(
  "US-CMP-34 RecurrenceEditor (%s controls)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it('weekly on Monday to Friday, 10 times: "Every weekday, 10 times. Next: …"', () => {
      renderIn(
        <RecurrenceEditor start={start} value="FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10" />,
      );
      expect(summary()).toBe("Every weekday, 10 times. Next: Mon 30 Nov, Tue 1 Dec, Wed 2 Dec.");
    });

    it("writes FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10 from the controls", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<RecurrenceEditor start={start} onValueChange={onValueChange} />);
      // Without a value it repeats weekly on the start's weekday.
      expect(screen.getByRole("button", { name: "Monday" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("combobox", { name: "Frequency" })).toHaveTextContent("week");
      expect(screen.getByRole("textbox", { name: "Repeat every" })).toHaveValue("1");
      for (const day of ["Tuesday", "Wednesday", "Thursday", "Friday"]) {
        await user.click(screen.getByRole("button", { name: day }));
      }
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR");
      await user.click(screen.getByRole("radio", { name: "After" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10");
      expect(summary()).toBe("Every weekday, 10 times. Next: Mon 30 Nov, Tue 1 Dec, Wed 2 Dec.");
    });

    it('monthly on the last Monday with no end reads "Last Monday of every month, no end date."', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<RecurrenceEditor start={start} onValueChange={onValueChange} />);
      await user.click(screen.getByRole("combobox", { name: "Frequency" }));
      await user.click(await screen.findByRole("option", { name: "month" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;BYMONTHDAY=30");
      // The choices follow from the start: the 30th, which is the last Monday of November.
      expect(screen.getByRole("radio", { name: "On day 30" })).toBeChecked();
      await user.click(screen.getByRole("radio", { name: "On the last Monday" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;BYDAY=-1MO");
      expect(screen.getByRole("radio", { name: "Never" })).toBeChecked();
      expect(sentence()).toBe("Last Monday of every month, no end date.");
      expect(summary()).toBe(
        "Last Monday of every month, no end date. Next: Mon 30 Nov, Mon 28 Dec, Mon 25 Jan.",
      );
    });

    it("says that day 30 skips months without a 30th", () => {
      renderIn(<RecurrenceEditor start={start} value="FREQ=MONTHLY;BYMONTHDAY=30" />);
      expect(summary()).toBe(
        "Day 30 of every month, skipping months without a 30th, no end date. Next: Mon 30 Nov, Wed 30 Dec, Sat 30 Jan.",
      );
    });

    it("weekday chips are toggle buttons named with the full day and aria-pressed", async () => {
      const user = userEvent.setup();
      renderIn(<RecurrenceEditor start={start} value="FREQ=WEEKLY;BYDAY=MO,WE" />);
      const group = screen.getByRole("group", { name: "Repeat on" });
      const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      for (const name of names) {
        const chip = screen.getByRole("button", { name });
        expect(group).toContainElement(chip);
        expect(chip).toHaveTextContent(name.charAt(0));
        expect(chip).toHaveAttribute(
          "aria-pressed",
          name === "Monday" || name === "Wednesday" ? "true" : "false",
        );
      }
      await user.click(screen.getByRole("button", { name: "Wednesday" }));
      expect(screen.getByRole("button", { name: "Wednesday" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      // The last day left can't be turned off.
      await user.click(screen.getByRole("button", { name: "Monday" }));
      expect(screen.getByRole("button", { name: "Monday" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it('"After" shows a number field for the count; "Never" hides it', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<RecurrenceEditor start={start} onValueChange={onValueChange} />);
      expect(screen.queryByRole("textbox", { name: "Number of times" })).toBeNull();
      await user.click(screen.getByRole("radio", { name: "After" }));
      const count = screen.getByRole("textbox", { name: "Number of times" });
      expect(count).toHaveValue("10");
      await user.clear(count);
      await user.type(count, "4");
      await user.tab();
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO;COUNT=4");
      await user.click(screen.getByRole("radio", { name: "Never" }));
      expect(screen.queryByRole("textbox", { name: "Number of times" })).toBeNull();
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO");
    });

    it('"On date" shows a date picker for the end date', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<RecurrenceEditor start={start} onValueChange={onValueChange} />);
      expect(screen.queryByRole("textbox", { name: "End date" })).toBeNull();
      await user.click(screen.getByRole("radio", { name: "On date" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO;UNTIL=20270228");
      expect(sentence()).toBe("Every Monday, until 28 Feb 2027.");
      const end = screen.getByRole("textbox", { name: "End date" });
      // The field shows the date the way the locale writes it (en-US here).
      expect(end).toHaveValue("Feb 28, 2027");
      expect(screen.getByRole("button", { name: "Open calendar" })).toBeInTheDocument();
      await user.clear(end);
      await user.type(end, "15 Jan 2027");
      await user.tab();
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO;UNTIL=20270115");
      expect(sentence()).toBe("Every Monday, until 15 Jan 2027.");
      await user.click(screen.getByRole("radio", { name: "Never" }));
      expect(screen.queryByRole("textbox", { name: "End date" })).toBeNull();
    });

    it("the end date can't be before the start", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <RecurrenceEditor
          start={start}
          value="FREQ=DAILY;UNTIL=20261231"
          onValueChange={onValueChange}
        />,
      );
      const end = screen.getByRole("textbox", { name: "End date" });
      await user.clear(end);
      await user.type(end, "1 Nov 2026");
      await user.tab();
      expect(screen.getByText(/isn't available/)).toBeInTheDocument();
      expect(onValueChange).not.toHaveBeenCalledWith(expect.stringContaining("UNTIL=20261101"));
    });

    it("reflects an RRULE passed in, and gives back the same text when nothing changed", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const value = "FREQ=MONTHLY;COUNT=5;INTERVAL=2;BYDAY=-1MO";
      renderIn(<RecurrenceEditor start={start} value={value} onValueChange={onValueChange} />);
      expect(screen.getByRole("textbox", { name: "Repeat every" })).toHaveValue("2");
      expect(screen.getByRole("combobox", { name: "Frequency" })).toHaveTextContent("months");
      expect(screen.getByRole("radio", { name: "On the last Monday" })).toBeChecked();
      expect(screen.getByRole("radio", { name: "After" })).toBeChecked();
      expect(screen.getByRole("textbox", { name: "Number of times" })).toHaveValue("5");
      expect(sentence()).toBe("Last Monday of every 2 months, 5 times.");
      // Change the count and change it back: the text is the one passed in, order and all.
      await user.click(screen.getByRole("radio", { name: "Never" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;INTERVAL=2;BYDAY=-1MO");
      await user.click(screen.getByRole("radio", { name: "After" }));
      await user.clear(screen.getByRole("textbox", { name: "Number of times" }));
      await user.type(screen.getByRole("textbox", { name: "Number of times" }), "5");
      await user.tab();
      expect(onValueChange).toHaveBeenLastCalledWith(value);
    });

    it("reflects weekly, daily and yearly rules", () => {
      const { unmount } = renderIn(
        <RecurrenceEditor start={start} value="FREQ=WEEKLY;INTERVAL=2;BYDAY=TH;UNTIL=20261231" />,
      );
      expect(screen.getByRole("button", { name: "Thursday" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("radio", { name: "On date" })).toBeChecked();
      expect(sentence()).toBe("Every 2 weeks on Thursday, until 31 Dec 2026.");
      unmount();
      const daily = renderIn(<RecurrenceEditor start={start} value="FREQ=DAILY;INTERVAL=3" />);
      expect(screen.getByRole("combobox", { name: "Frequency" })).toHaveTextContent("days");
      expect(screen.queryByRole("group", { name: "Repeat on" })).toBeNull();
      daily.unmount();
      renderIn(<RecurrenceEditor start={start} value="FREQ=YEARLY" />);
      expect(screen.getByText("On 30 Nov")).toBeInTheDocument();
      expect(summary()).toBe(
        "Every year on 30 Nov, no end date. Next: Mon 30 Nov, Tue 30 Nov, Thu 30 Nov.",
      );
    });

    it("advanced: picks any position and day of the month, and the month of a year", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const { unmount } = renderIn(
        <RecurrenceEditor
          start={start}
          variant="advanced"
          value="FREQ=MONTHLY;BYDAY=-1MO"
          onValueChange={onValueChange}
        />,
      );
      await user.click(screen.getByRole("combobox", { name: "Which" }));
      await user.click(await screen.findByRole("option", { name: "second" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=MONTHLY;BYDAY=2MO");
      await user.click(screen.getByRole("combobox", { name: "Day" }));
      await user.click(await screen.findByRole("option", { name: "weekday" }));
      expect(onValueChange).toHaveBeenLastCalledWith(
        "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=2",
      );
      expect(sentence()).toBe("Second weekday of every month, no end date.");
      unmount();
      renderIn(
        <RecurrenceEditor
          start={start}
          variant="advanced"
          value="FREQ=YEARLY"
          onValueChange={onValueChange}
        />,
      );
      await user.click(screen.getByRole("combobox", { name: "Month" }));
      await user.click(await screen.findByRole("option", { name: "March" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=30");
    });

    it("keeps parts it has no control for, such as BYHOUR", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <RecurrenceEditor
          start={start}
          value="FREQ=WEEKLY;BYDAY=MO;BYHOUR=9"
          onValueChange={onValueChange}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Friday" }));
      expect(onValueChange).toHaveBeenLastCalledWith("FREQ=WEEKLY;BYDAY=MO,FR;BYHOUR=9");
    });

    it("says when the rule can't be read", () => {
      renderIn(<RecurrenceEditor start={start} value="FREQ=FORTNIGHTLY" />);
      expect(screen.getByRole("alert")).toHaveTextContent("This rule can't be read");
    });

    it("follows a controlled value", async () => {
      const { rerender } = renderIn(
        <RecurrenceEditor start={start} value="FREQ=WEEKLY;BYDAY=MO" />,
      );
      rerender(
        <PrimitivesProvider value={primitive}>
          <RecurrenceEditor start={start} value="FREQ=DAILY;COUNT=3" />
        </PrimitivesProvider>,
      );
      await waitFor(() => expect(sentence()).toBe("Every day, 3 times."));
    });

    it("has no axe violations", async () => {
      const { container } = renderIn(
        <div>
          <RecurrenceEditor start={start} value="FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=10" />
          <RecurrenceEditor start={start} value="FREQ=MONTHLY;BYDAY=-1MO" variant="advanced" />
        </div>,
      );
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
