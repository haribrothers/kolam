import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

/**
 * A quick arrow press: the key is released before focus moves (Radix moves focus on a timer), so
 * selection must not depend on the key still being down.
 */
async function pressArrow(key: string) {
  const before = document.activeElement;
  await userEvent.keyboard(`{${key}}`);
  await waitFor(() => expect(document.activeElement).not.toBe(before));
}

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

describe.each(eachPrimitive(implementations))(
  "SegmentedControl (%s)",
  (_name, SegmentedControl) => {
    const option = (label: string) => screen.getByRole("radio", { name: label });

    it("is a named radiogroup with one radio per option", () => {
      render(<SegmentedControl aria-label="Calendar range" options={ranges} defaultValue="week" />);
      expect(screen.getByRole("radiogroup", { name: "Calendar range" })).toBeInTheDocument();
      expect(screen.getAllByRole("radio")).toHaveLength(3);
      expect(option("Week")).toHaveAttribute("aria-checked", "true");
      expect(option("Day")).toHaveAttribute("aria-checked", "false");
    });

    it("selects the first enabled option when no value is given", () => {
      render(<SegmentedControl aria-label="Calendar range" options={ranges} />);
      expect(option("Day")).toHaveAttribute("aria-checked", "true");
    });

    it("moves focus and selection together with Right, and Tab then leaves the control", async () => {
      const onValueChange = vi.fn();
      render(
        <>
          <SegmentedControl
            aria-label="Calendar range"
            options={ranges}
            defaultValue="week"
            onValueChange={onValueChange}
          />
          <button type="button">After</button>
        </>,
      );
      await userEvent.tab();
      expect(option("Week")).toHaveFocus();
      await pressArrow("ArrowRight");
      expect(option("Month")).toHaveFocus();
      expect(option("Month")).toHaveAttribute("aria-checked", "true");
      expect(option("Week")).toHaveAttribute("aria-checked", "false");
      expect(onValueChange).toHaveBeenLastCalledWith("month");
      await userEvent.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("skips a disabled option with the arrow keys", async () => {
      render(
        <SegmentedControl
          aria-label="Billing period"
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "lifetime", label: "Lifetime", disabled: true },
            { value: "yearly", label: "Yearly" },
          ]}
        />,
      );
      await userEvent.tab();
      expect(option("Monthly")).toHaveFocus();
      await pressArrow("ArrowRight");
      expect(option("Yearly")).toHaveFocus();
      expect(option("Yearly")).toHaveAttribute("aria-checked", "true");
      expect(option("Lifetime")).toHaveAttribute("aria-checked", "false");
    });

    it("selects on click and follows a controlled value", async () => {
      const onValueChange = vi.fn();
      const { rerender } = render(
        <SegmentedControl
          aria-label="Calendar range"
          options={ranges}
          value="day"
          onValueChange={onValueChange}
        />,
      );
      await userEvent.click(option("Month"));
      expect(onValueChange).toHaveBeenCalledWith("month");
      expect(option("Day")).toHaveAttribute("aria-checked", "true");
      rerender(<SegmentedControl aria-label="Calendar range" options={ranges} value="month" />);
      expect(option("Month")).toHaveAttribute("aria-checked", "true");
    });

    it("slides the highlight over --indicator-duration, and jumps with reduced motion", () => {
      const { container } = render(<SegmentedControl aria-label="Range" options={ranges} />);
      const indicator = container.querySelector("[data-slot=segmented-control-indicator]");
      expect(indicator).toHaveAttribute("aria-hidden", "true");
      // Only motion-safe: with reduced motion there is no transition, so it jumps.
      // It moves by its two edges, each over its share of --indicator-duration.
      expect(indicator?.className).toContain(
        "data-[animate]:motion-safe:[transition-property:--indicator-start,--indicator-end]",
      );
      expect(indicator?.className).toContain("var(--indicator-duration,var(--duration-base))");
      expect(indicator?.className).not.toMatch(/(^|\s)(data-\[animate\]:)?transition-/);
    });

    it("uses 28 px options at sm, 32 px at md, and equal widths at full width", () => {
      const { rerender } = render(
        <SegmentedControl aria-label="Range" options={ranges} size="sm" />,
      );
      expect(option("Day").className).toMatch(/h-chip/);
      rerender(<SegmentedControl aria-label="Range" options={ranges} size="md" fullWidth />);
      expect(option("Day").className).toMatch(/h-control-sm/);
      expect(option("Day").className).toMatch(/flex-1 basis-0/);
      expect(screen.getByRole("radiogroup").className).toMatch(/w-full/);
    });

    it("warns in development about fewer than two options", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(<SegmentedControl aria-label="One" options={[{ value: "a", label: "A" }]} />);
      expect(warn).toHaveBeenCalledWith(
        "SegmentedControl: use 2 to 5 options; a Select suits longer lists.",
      );
      warn.mockRestore();
    });

    it("has no axe violations", async () => {
      const { container } = render(
        <SegmentedControl
          aria-label="Billing period"
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "lifetime", label: "Lifetime", disabled: true },
          ]}
        />,
      );
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
