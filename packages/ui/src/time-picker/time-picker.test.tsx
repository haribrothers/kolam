import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { Temporal } from "temporal-polyfill";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { formatTime, localeHourCycle, TimePicker } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const time = (hour: number, minute: number) => new Temporal.PlainTime(hour, minute);
const hours = () => screen.getByRole("spinbutton", { name: "Hours" });
const minutes = () => screen.getByRole("spinbutton", { name: "Minutes" });
const period = () => screen.getByRole("spinbutton", { name: "AM or PM" });

/** The field as it reads on screen: "09 : 30 AM" or "21 : 30". */
function shown(): string {
  const base = `${hours().textContent} : ${minutes().textContent}`;
  const am = screen.queryByRole("spinbutton", { name: "AM or PM" });
  return am ? `${base} ${am.textContent}` : base;
}

it("reads 12 or 24 hours from the locale", () => {
  expect(localeHourCycle("en-US")).toBe(12);
  expect(localeHourCycle("en-GB")).toBe(24);
  expect(localeHourCycle("hi-IN")).toBe(12);
  expect(localeHourCycle("de-DE")).toBe(24);
  expect(formatTime(time(0, 5), 12)).toBe("12:05 AM");
  expect(formatTime(time(12, 0), 12)).toBe("12:00 PM");
  expect(formatTime(time(21, 30), 24)).toBe("21:30");
});

// TimePicker has no primitive of its own; its list opens in the installed popover.
describe.each(eachPrimitive({ "base-ui": TimePicker, radix: TimePicker }))(
  "US-CMP-33 TimePicker (%s popover)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("Up on the minutes adds the step; Left moves focus to the hours", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <TimePicker
          aria-label="Start"
          hourCycle={12}
          step={15}
          defaultValue={time(9, 30)}
          onValueChange={onValueChange}
        />,
      );
      minutes().focus();
      await user.keyboard("{ArrowUp}");
      expect(minutes()).toHaveTextContent("45");
      expect(onValueChange).toHaveBeenLastCalledWith(time(9, 45));
      await user.keyboard("{ArrowUp}");
      expect(minutes()).toHaveTextContent("00");
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(minutes()).toHaveTextContent("30");
      await user.keyboard("{ArrowLeft}");
      expect(hours()).toHaveFocus();
      await user.keyboard("{ArrowRight}{ArrowRight}");
      expect(period()).toHaveFocus();
    });

    it("snaps to the step from a time between steps, and steps 1 minute by default", async () => {
      const user = userEvent.setup();
      const { unmount } = renderIn(
        <TimePicker aria-label="Start" hourCycle={24} step={15} defaultValue={time(9, 32)} />,
      );
      minutes().focus();
      await user.keyboard("{ArrowUp}");
      expect(minutes()).toHaveTextContent("45");
      unmount();
      renderIn(<TimePicker aria-label="Start" hourCycle={24} defaultValue={time(9, 32)} />);
      minutes().focus();
      await user.keyboard("{ArrowUp}");
      expect(minutes()).toHaveTextContent("33");
    });

    it('shows "09 : 30 AM" for a 12-hour locale and "21 : 30" for a 24-hour one', () => {
      const { unmount } = renderIn(
        <TimePicker aria-label="Start" locale="en-US" defaultValue={time(9, 30)} />,
      );
      expect(shown()).toBe("09 : 30 AM");
      unmount();
      renderIn(<TimePicker aria-label="Start" locale="en-GB" defaultValue={time(21, 30)} />);
      expect(shown()).toBe("21 : 30");
      expect(screen.queryByRole("spinbutton", { name: "AM or PM" })).toBeNull();
    });

    it("hourCycle overrides the locale, and a new hour cycle keeps the time", () => {
      const { rerender } = renderIn(
        <TimePicker aria-label="Start" locale="en-GB" hourCycle={12} defaultValue={time(21, 30)} />,
      );
      expect(shown()).toBe("09 : 30 PM");
      rerender(
        <PrimitivesProvider value={primitive}>
          <TimePicker aria-label="Start" locale="en-GB" defaultValue={time(21, 30)} />
        </PrimitivesProvider>,
      );
      expect(shown()).toBe("21 : 30");
    });

    it('typing "25" in the hours of a 24-hour picker says "Hours go up to 23"', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <TimePicker
          aria-label="Start"
          hourCycle={24}
          defaultValue={time(0, 0)}
          onValueChange={onValueChange}
        />,
      );
      hours().focus();
      await user.keyboard("25");
      expect(hours()).toHaveTextContent("25");
      const message = screen.getByText("Hours go up to 23");
      expect(hours()).toHaveAttribute("aria-invalid", "true");
      expect(hours().getAttribute("aria-describedby")).toContain(message.id);
      // An invalid field holds no time.
      expect(onValueChange).toHaveBeenLastCalledWith(null);
      // Focus stays on the hours to fix them.
      expect(hours()).toHaveFocus();
      await user.keyboard("{Backspace}21");
      expect(screen.queryByText("Hours go up to 23")).toBeNull();
      expect(onValueChange).toHaveBeenLastCalledWith(time(21, 0));
    });

    it("says hours go up to 12 on a 12-hour picker", async () => {
      const user = userEvent.setup();
      renderIn(<TimePicker aria-label="Start" hourCycle={12} defaultValue={time(1, 0)} />);
      hours().focus();
      await user.keyboard("13");
      expect(screen.getByText("Hours go up to 12")).toBeInTheDocument();
      await user.keyboard("{Backspace}00");
      expect(screen.getByText("Hours start at 1")).toBeInTheDocument();
    });

    it("typing fills the segments and moves on: 9, 3, 0, P gives 09:30 PM", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(<TimePicker aria-label="Start" hourCycle={12} onValueChange={onValueChange} />);
      expect(shown()).toBe("-- : -- AM");
      expect(hours()).toHaveAttribute("aria-valuetext", "Empty");
      hours().focus();
      await user.keyboard("9");
      expect(minutes()).toHaveFocus();
      await user.keyboard("30");
      expect(period()).toHaveFocus();
      await user.keyboard("p");
      expect(shown()).toBe("09 : 30 PM");
      expect(onValueChange).toHaveBeenLastCalledWith(time(21, 30));
      await user.keyboard("{ArrowDown}");
      expect(onValueChange).toHaveBeenLastCalledWith(time(9, 30));
    });

    it("Up and Down wrap the hours, and Backspace clears a segment", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <TimePicker
          aria-label="Start"
          hourCycle={24}
          defaultValue={time(23, 15)}
          onValueChange={onValueChange}
        />,
      );
      hours().focus();
      await user.keyboard("{ArrowUp}");
      expect(hours()).toHaveTextContent("00");
      await user.keyboard("{ArrowDown}");
      expect(hours()).toHaveTextContent("23");
      expect(hours()).toHaveAttribute("aria-valuenow", "23");
      await user.keyboard("{Backspace}");
      expect(hours()).toHaveTextContent("--");
      expect(onValueChange).toHaveBeenLastCalledWith(null);
    });

    it("follows a controlled value and submits HH:MM with a form", () => {
      const { container, rerender } = renderIn(
        <TimePicker aria-label="Start" hourCycle={24} value={time(9, 5)} name="start" />,
      );
      expect(container.querySelector("input[name=start]")).toHaveValue("09:05");
      rerender(
        <PrimitivesProvider value={primitive}>
          <TimePicker aria-label="Start" hourCycle={24} value={time(18, 40)} name="start" />
        </PrimitivesProvider>,
      );
      expect(shown()).toBe("18 : 40");
      expect(container.querySelector("input[name=start]")).toHaveValue("18:40");
    });

    it("the list variant lists times 15 minutes apart and picks one", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <TimePicker
          aria-label="Start"
          variant="list"
          hourCycle={12}
          defaultValue={time(9, 30)}
          onValueChange={onValueChange}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Show times" }));
      const list = await screen.findByRole("listbox", { name: "Times" });
      const options = within(list)
        .getAllByRole("option")
        .map((option) => option.textContent);
      expect(options).toHaveLength(96);
      const nine = options.indexOf("09:00 AM");
      expect(options.slice(nine, nine + 4)).toEqual([
        "09:00 AM",
        "09:15 AM",
        "09:30 AM",
        "09:45 AM",
      ]);
      const selected = within(list).getByRole("option", { selected: true });
      expect(selected).toHaveTextContent("09:30 AM");
      await waitFor(() => expect(selected).toHaveFocus());
      await user.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith(time(9, 45));
      await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
      expect(shown()).toBe("09 : 45 AM");
      await user.click(screen.getByRole("button", { name: "Show times" }));
      await user.click(await screen.findByRole("option", { name: "02:15 PM" }));
      expect(onValueChange).toHaveBeenLastCalledWith(time(14, 15));
    });

    it("the list follows the step and the hour cycle", async () => {
      const user = userEvent.setup();
      renderIn(<TimePicker aria-label="Start" variant="list" hourCycle={24} step={30} />);
      await user.click(screen.getByRole("button", { name: "Show times" }));
      const options = within(await screen.findByRole("listbox")).getAllByRole("option");
      expect(options).toHaveLength(48);
      expect(options.slice(0, 3).map((o) => o.textContent)).toEqual(["00:00", "00:30", "01:00"]);
      // Focus moves in once the list is placed against the field.
      await waitFor(() => expect(options[0]).toHaveFocus());
    });

    it("can't be changed while disabled", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      renderIn(
        <TimePicker
          aria-label="Start"
          hourCycle={24}
          defaultValue={time(9, 0)}
          disabled
          onValueChange={onValueChange}
        />,
      );
      expect(hours()).toHaveAttribute("aria-disabled", "true");
      expect(hours()).toHaveAttribute("tabindex", "-1");
      hours().focus();
      await user.keyboard("{ArrowUp}5");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("has no axe violations, closed and with the list open", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(
        <div>
          <TimePicker aria-label="Start" hourCycle={12} defaultValue={time(9, 30)} />
          <TimePicker aria-label="End" variant="list" hourCycle={12} defaultValue={time(10, 0)} />
          <TimePicker aria-label="Broken" hourCycle={24} error="Pick a time" />
        </div>,
      );
      expect((await axe(container)).violations).toEqual([]);
      await user.click(screen.getByRole("button", { name: "Show times" }));
      await screen.findByRole("listbox");
      const open = await axe(document.body, { rules: { region: { enabled: false } } });
      expect(open.violations).toEqual([]);
    });
  },
);
