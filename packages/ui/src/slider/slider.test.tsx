import { eachPrimitive, type PrimitiveImplementations } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations, type RadixSliderProps } from ".";

// Both variants accept an array value; the Base UI variant also takes a plain number.
const rows = eachPrimitive(
  implementations as unknown as PrimitiveImplementations<ComponentType<RadixSliderProps>>,
);

const valueNow = (slider: HTMLElement) => Number(slider.getAttribute("aria-valuenow"));

describe.each(rows)("US-CMP-07 Slider (%s)", (name, Slider) => {
  it("moves by one step on each arrow key", async () => {
    const onValueChange = vi.fn();
    render(
      <Slider aria-label="Volume" defaultValue={[50]} step={5} onValueChange={onValueChange} />,
    );
    const slider = screen.getByRole("slider", { name: "Volume" });
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(valueNow(slider)).toBe(55);
    await userEvent.keyboard("{ArrowUp}");
    expect(valueNow(slider)).toBe(60);
    await userEvent.keyboard("{ArrowLeft}{ArrowDown}{ArrowDown}");
    expect(valueNow(slider)).toBe(45);
    expect(onValueChange).toHaveBeenCalledTimes(5);
  });

  it("moves by 10 on Page Up and Page Down from 0 to 100", async () => {
    render(<Slider aria-label="Volume" defaultValue={[48]} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{PageUp}");
    expect(valueNow(slider)).toBe(58);
    await userEvent.keyboard("{PageDown}{PageDown}");
    expect(valueNow(slider)).toBe(38);
  });

  it("jumps to min and max on Home and End", async () => {
    render(<Slider aria-label="Volume" defaultValue={[30]} min={10} max={90} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{End}");
    expect(valueNow(slider)).toBe(90);
    await userEvent.keyboard("{Home}");
    expect(valueNow(slider)).toBe(10);
  });

  it("labels the thumbs of a range Minimum and Maximum by default, or with thumbLabels", () => {
    const { rerender } = render(<Slider aria-label="Price" defaultValue={[20, 80]} />);
    expect(screen.getByRole("group", { name: "Price" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Minimum" })).toHaveAttribute("aria-valuenow", "20");
    expect(screen.getByRole("slider", { name: "Maximum" })).toHaveAttribute("aria-valuenow", "80");
    rerender(
      <Slider aria-label="Price" defaultValue={[20, 80]} thumbLabels={["Lowest", "Highest"]} />,
    );
    expect(screen.getByRole("slider", { name: "Lowest" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Highest" })).toBeInTheDocument();
  });

  it("stops a range thumb at the other thumb's value", async () => {
    const onValueChange = vi.fn();
    render(<Slider aria-label="Price" defaultValue={[20, 60]} onValueChange={onValueChange} />);
    const minimum = screen.getByRole("slider", { name: "Minimum" });
    minimum.focus();
    await userEvent.keyboard("{End}");
    expect(valueNow(minimum)).toBe(60);
    await userEvent.keyboard("{ArrowRight}{PageUp}");
    expect(valueNow(minimum)).toBe(60);
    expect(valueNow(screen.getByRole("slider", { name: "Maximum" }))).toBe(60);
    expect(minimum).toHaveFocus();
  });

  it("shows the current value in the tooltip of a focused thumb", async () => {
    render(<Slider aria-label="Volume" defaultValue={[47]} />);
    const slider = screen.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    const thumb = slider.closest(".group\\/thumb") as HTMLElement;
    const tooltip = thumb.querySelector("[aria-hidden=true]") as HTMLElement;
    expect(tooltip).toHaveTextContent("48");
    expect(tooltip.className).toMatch(/group-focus-within\/thumb:opacity-100/);
    expect(tooltip.className).toMatch(/group-data-dragging\/thumb:opacity-100/);
  });

  it("keeps the tooltip visible with showValue, and labels marks under the track", () => {
    render(
      <Slider aria-label="Volume" defaultValue={[75]} showValue marks={[0, 25, 50, 75, 100]} />,
    );
    const thumb = screen.getByRole("slider").closest(".group\\/thumb") as HTMLElement;
    expect(thumb.querySelector("[aria-hidden=true]")?.className).toMatch(/\bopacity-100\b/);
    const marks = thumb.closest("[data-slot=slider]")?.lastElementChild as HTMLElement;
    expect(marks).toHaveAttribute("aria-hidden", "true");
    expect([...marks.children].map((mark) => mark.textContent)).toEqual([
      "0",
      "25",
      "50",
      "75",
      "100",
    ]);
  });

  it.runIf(name === "radix")("gives the Radix variant's value as number[]", async () => {
    const onValueChange = vi.fn();
    render(<Slider aria-label="Volume" value={[10]} onValueChange={onValueChange} />);
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledWith([11]);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Slider aria-label="Volume" defaultValue={[48]} />
        <Slider aria-label="Price" defaultValue={[20, 80]} marks={[0, 50, 100]} />
        <Slider aria-label="Disabled" defaultValue={[40]} disabled />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-CMP-07 Slider (base-ui) value shape", () => {
  it("takes and gives a plain number for one thumb", async () => {
    const Slider = implementations["base-ui"];
    const onValueChange = vi.fn();
    render(<Slider aria-label="Volume" value={10} onValueChange={onValueChange} />);
    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledWith(11);
  });
});
