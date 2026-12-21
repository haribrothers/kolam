import { MotionConfig } from "@kolamui/motion";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { WheelPicker } from ".";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function Months(props: Partial<Parameters<typeof WheelPicker>[0]>) {
  const [value, setValue] = useState("March");
  return (
    <WheelPicker label="Month" options={months} value={value} onValueChange={setValue} {...props} />
  );
}

const wheel = () => screen.getByRole("listbox", { name: "Month" });
const selected = () => screen.getByRole("option", { selected: true });

/** The row of the drum that is seen for an option; the drum itself is hidden from assistive tech. */
const row = (name: string) =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=wheel-picker] [aria-hidden] > div")].find(
    (node) => node.dataset.label === name,
  ) as HTMLElement;

describe("US-MOT-64 WheelPicker", () => {
  it("is a listbox with the selected option, and the selected option is its active descendant", async () => {
    const { container } = render(<Months />);
    expect(selected()).toHaveTextContent("March");
    expect(wheel()).toHaveAttribute("aria-activedescendant", selected().id);
    expect(screen.getAllByRole("option")).toHaveLength(12);
    expect((await axe(container)).violations).toEqual([]);
  });

  it("moves one option with Up and Down, five with Page Up and Page Down, and to the ends with Home and End", async () => {
    render(<Months />);
    await userEvent.tab();
    expect(wheel()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(selected()).toHaveTextContent("April");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(selected()).toHaveTextContent("February");
    await userEvent.keyboard("{PageDown}");
    expect(selected()).toHaveTextContent("July");
    await userEvent.keyboard("{PageUp}");
    expect(selected()).toHaveTextContent("February");
    await userEvent.keyboard("{End}");
    expect(selected()).toHaveTextContent("December");
    await userEvent.keyboard("{ArrowDown}");
    expect(selected()).toHaveTextContent("December");
    await userEvent.keyboard("{Home}");
    expect(selected()).toHaveTextContent("January");
  });

  it("turns on round from the last option to the first with loop", async () => {
    render(<Months loop />);
    await userEvent.tab();
    await userEvent.keyboard("{End}{ArrowDown}");
    expect(selected()).toHaveTextContent("January");
    await userEvent.keyboard("{ArrowUp}");
    expect(selected()).toHaveTextContent("December");
  });

  it("jumps to the next option starting with a typed letter", async () => {
    render(<Months />);
    await userEvent.tab();
    await userEvent.keyboard("j");
    expect(selected()).toHaveTextContent("June");
    await new Promise((done) => setTimeout(done, 750));
    await userEvent.keyboard("j");
    expect(selected()).toHaveTextContent("July");
    await new Promise((done) => setTimeout(done, 750));
    await userEvent.keyboard("j");
    expect(selected()).toHaveTextContent("January");
  });

  it("turns each row round the wheel in 3D, the selected one facing out", () => {
    render(
      <MotionConfig reducedMotion="always">
        <Months />
      </MotionConfig>,
    );
    const march = row("March");
    const april = row("April");
    expect(march.style.transform).toMatch(/^rotateX\(0deg\) translateZ\(/);
    expect(april.style.transform).toMatch(/^rotateX\(-30deg\)/);
    // Rows beyond the five shown are not drawn.
    expect(row("December").style.opacity).toBe("0");
  });

  it("snaps a drag to the nearest option and tells the caller once it settles", () => {
    const onValueChange = vi.fn();
    render(
      <MotionConfig reducedMotion="always">
        <WheelPicker
          label="Month"
          options={months}
          defaultValue="March"
          onValueChange={onValueChange}
        />
      </MotionConfig>,
    );
    fireEvent.pointerDown(wheel(), { pointerId: 1, clientY: 200, button: 0, pointerType: "mouse" });
    // Two rows up (36 px each) and a little: it settles on the nearest.
    fireEvent.pointerMove(wheel(), { pointerId: 1, clientY: 200 - 36 * 2 - 10 });
    fireEvent.pointerUp(wheel(), { pointerId: 1, clientY: 200 - 36 * 2 - 10 });
    expect(onValueChange).toHaveBeenCalledWith("May");
    expect(selected()).toHaveTextContent("May");
  });

  it("jumps to its new option with reduced motion", async () => {
    render(
      <MotionConfig reducedMotion="always">
        <Months />
      </MotionConfig>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(row("April").style.transform).toMatch(/^rotateX\(0deg\)/);
  });

  it("shows 3 to 9 rows", () => {
    const { rerender } = render(<WheelPicker label="Month" options={months} visible={12} />);
    expect(wheel().style.height).toBe("calc(var(--k-row) * 9)");
    rerender(<WheelPicker label="Month" options={months} visible={1} />);
    expect(wheel().style.height).toBe("calc(var(--k-row) * 3)");
  });
});
