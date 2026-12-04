import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";

describe.each(eachPrimitive(implementations))(
  "US-CMP-06 RadioGroup (%s)",
  (_name, { RadioGroup, RadioGroupItem }) => {
    function Billing(props: { onValueChange?: (value: string) => void; defaultValue?: string }) {
      return (
        <>
          <button type="button">Before</button>
          <RadioGroup aria-label="Billing" defaultValue="yearly" {...props}>
            <RadioGroupItem value="monthly" label="Monthly" />
            <RadioGroupItem value="yearly" label="Yearly" />
            <RadioGroupItem value="lifetime" label="Lifetime" />
          </RadioGroup>
        </>
      );
    }

    it("is a named radiogroup of named radios", () => {
      render(<Billing />);
      expect(screen.getByRole("radiogroup", { name: "Billing" })).toBeInTheDocument();
      expect(screen.getAllByRole("radio")).toHaveLength(3);
      expect(screen.getByRole("radio", { name: "Yearly" })).toBeChecked();
    });

    it("puts focus on the selected item when the person tabs in", async () => {
      render(<Billing />);
      screen.getByRole("button", { name: "Before" }).focus();
      await userEvent.tab();
      expect(screen.getByRole("radio", { name: "Yearly" })).toHaveFocus();
    });

    it("focuses and selects the next option on Down", async () => {
      const onValueChange = vi.fn();
      render(<Billing onValueChange={onValueChange} defaultValue="monthly" />);
      screen.getByRole("button", { name: "Before" }).focus();
      await userEvent.tab();
      expect(screen.getByRole("radio", { name: "Monthly" })).toHaveFocus();
      // Held like a real key press: Radix selects on the focus that follows an arrow key down.
      await userEvent.keyboard("{ArrowDown>}");
      const yearly = screen.getByRole("radio", { name: "Yearly" });
      expect(yearly).toHaveFocus();
      expect(yearly).toBeChecked();
      expect(onValueChange).toHaveBeenLastCalledWith("yearly");
      await userEvent.keyboard("{/ArrowDown}{ArrowRight>}");
      expect(screen.getByRole("radio", { name: "Lifetime" })).toHaveFocus();
      expect(onValueChange).toHaveBeenLastCalledWith("lifetime");
    });

    it("selects an item when its label is clicked, and follows a controlled value", async () => {
      const onValueChange = vi.fn();
      const { rerender } = render(
        <RadioGroup aria-label="Billing" value="monthly" onValueChange={onValueChange}>
          <RadioGroupItem value="monthly" label="Monthly" />
          <RadioGroupItem value="yearly" label="Yearly" />
        </RadioGroup>,
      );
      await userEvent.click(screen.getByText("Yearly"));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith("yearly");
      rerender(
        <RadioGroup aria-label="Billing" value="yearly" onValueChange={onValueChange}>
          <RadioGroupItem value="monthly" label="Monthly" />
          <RadioGroupItem value="yearly" label="Yearly" />
        </RadioGroup>,
      );
      expect(screen.getByRole("radio", { name: "Yearly" })).toBeChecked();
    });

    it("skips a disabled option", async () => {
      render(
        <RadioGroup aria-label="Payment" defaultValue="card">
          <RadioGroupItem value="card" label="Card" />
          <RadioGroupItem value="bank" label="Bank transfer" disabled />
          <RadioGroupItem value="upi" label="UPI" />
        </RadioGroup>,
      );
      await userEvent.tab();
      await userEvent.keyboard("{ArrowDown}");
      expect(screen.getByRole("radio", { name: "UPI" })).toHaveFocus();
    });

    it("renders cards that are clickable all over, at least 44 px tall, laid out in a row", async () => {
      render(
        <RadioGroup aria-label="Plan" variant="cards" orientation="horizontal" defaultValue="pro">
          <RadioGroupItem value="pro" label="Pro" description="One developer" />
          <RadioGroupItem value="team" label="Team" description="Up to 10 people" />
        </RadioGroup>,
      );
      const group = screen.getByRole("radiogroup");
      expect(group).toHaveAttribute("data-orientation", "horizontal");
      expect(group.className).toMatch(/flex-row/);
      const team = screen.getByRole("radio", { name: "Team" });
      expect(team).toHaveAccessibleDescription("Up to 10 people");
      expect(team.closest("label")?.className).toMatch(/min-h-touch-min/);
      await userEvent.click(screen.getByText("Up to 10 people"));
      expect(team).toBeChecked();
    });

    it("has no axe violations", async () => {
      const { container } = render(
        <>
          <Billing />
          <RadioGroup aria-label="Plan" variant="cards" defaultValue="pro">
            <RadioGroupItem value="pro" label="Pro" description="One developer" />
            <RadioGroupItem value="team" label="Team" description="Up to 10 people" disabled />
          </RadioGroup>
        </>,
      );
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
