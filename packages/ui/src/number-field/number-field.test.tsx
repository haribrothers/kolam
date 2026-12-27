import { eachPrimitive } from "@internal/testing/primitives";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { implementations, NumberField } from ".";

describe.each(eachPrimitive(implementations))(
  "US-CMP-05 NumberField (%s)",
  (_name, NumberField) => {
    it("is a labelled text field with Decrease and Increase buttons", () => {
      render(<NumberField label="Seats" defaultValue={4} />);
      expect(screen.getByRole("textbox", { name: "Seats" })).toHaveValue("4");
      expect(screen.getByRole("button", { name: "Decrease" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Increase" })).toBeInTheDocument();
    });

    it("changes by 1, 10 or 100 on Up, Shift + Up and Page Up, and jumps to max on End", async () => {
      const onValueChange = vi.fn();
      render(
        <NumberField label="Seats" defaultValue={0} max={500} onValueChange={onValueChange} />,
      );
      const input = screen.getByRole("textbox", { name: "Seats" });
      input.focus();
      await userEvent.keyboard("{ArrowUp}");
      expect(onValueChange).toHaveBeenLastCalledWith(1);
      await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
      expect(onValueChange).toHaveBeenLastCalledWith(11);
      await userEvent.keyboard("{PageUp}");
      expect(onValueChange).toHaveBeenLastCalledWith(111);
      expect(input).toHaveValue("111");
      await userEvent.keyboard("{PageDown}{ArrowDown}");
      expect(onValueChange).toHaveBeenLastCalledWith(10);
      await userEvent.keyboard("{End}");
      expect(onValueChange).toHaveBeenLastCalledWith(500);
      expect(input).toHaveValue("500");
    });

    it("jumps to min on Home and disables Decrease at min", async () => {
      render(<NumberField label="Seats" defaultValue={5} min={1} />);
      const input = screen.getByRole("textbox", { name: "Seats" });
      expect(screen.getByRole("button", { name: "Decrease" })).toBeEnabled();
      input.focus();
      await userEvent.keyboard("{Home}");
      expect(input).toHaveValue("1");
      expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
    });

    it('shows "1,200" in the current locale once the field loses focus', async () => {
      const onValueChange = vi.fn();
      render(<NumberField label="Amount" onValueChange={onValueChange} />);
      const input = screen.getByRole("textbox", { name: "Amount" });
      await userEvent.type(input, "1200");
      expect(input).toHaveValue("1200");
      await userEvent.tab();
      expect(input).toHaveValue(new Intl.NumberFormat().format(1200));
      expect(onValueChange).toHaveBeenLastCalledWith(1200);
    });

    it("steps with the buttons and keeps the value within the limits", async () => {
      render(<NumberField label="Seats" defaultValue={99} max={100} />);
      const input = screen.getByRole("textbox", { name: "Seats" });
      await userEvent.click(screen.getByRole("button", { name: "Increase" }));
      expect(input).toHaveValue("100");
      expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
    });

    it("shows a unit after the number and describes the field with it", () => {
      render(<NumberField label="Width" defaultValue={24} unit="px" />);
      const input = screen.getByRole("textbox", { name: "Width" });
      expect(input).toHaveAccessibleDescription("px");
      expect(screen.getByText("px")).toBeVisible();
    });

    it("makes the label a scrub area with scrub", () => {
      const { container } = render(<NumberField label="Opacity" defaultValue={50} scrub />);
      const area = container.querySelector("[data-slot=number-field-scrub]");
      expect(area).toContainElement(screen.getByText("Opacity"));
    });

    it("shows an error and marks the field invalid", () => {
      render(<NumberField label="Seats" defaultValue={140} error="Up to 100 seats" />);
      const input = screen.getByRole("textbox", { name: "Seats" });
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription("Up to 100 seats");
    });

    it("has no axe violations", async () => {
      const { container } = render(
        <>
          <NumberField label="Seats" defaultValue={4} min={1} />
          <NumberField label="Width" defaultValue={24} unit="px" />
          <NumberField label="Team size" defaultValue={140} error="Up to 100 seats" />
          <NumberField aria-label="Quantity" defaultValue={1} size="sm" disabled />
        </>,
      );
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);

describe.each(eachPrimitive(fieldImplementations))(
  "NumberField in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("floats the label inside the number field and keeps it up with a number (D-204)", () => {
      const { container } = render(
        wrap(
          <Field label="Seats" labelPlacement="floating">
            <NumberField defaultValue={4} min={1} />
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      const input = screen.getByRole("textbox", { name: "Seats" });
      expect(box).toContainElement(input);
      expect(label).toHaveAttribute("for", input.id);
      expect(box).toHaveAttribute("data-filled");
    });
  },
);

describe("US-MOT-66 the scrub label moves one step per --scrub-step-distance", () => {
  it("changes the value by one step for every 4 px of drag, whatever the number of moves", () => {
    const { container } = render(<NumberField label="Width" defaultValue={10} scrub />);
    const area = container.querySelector("[data-slot=number-field-scrub]") as HTMLElement;
    const input = screen.getByRole("textbox", { name: "Width" });
    fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 106 });
    expect(input).toHaveValue("11");
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 148 });
    expect(input).toHaveValue("22");
    fireEvent.pointerUp(area, { pointerId: 1, clientX: 148 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 200 });
    expect(input).toHaveValue("22");
  });
});
