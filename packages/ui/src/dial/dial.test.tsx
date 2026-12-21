import { MotionConfig } from "@kolamui/motion";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Dial } from ".";

const still = (children: ReactNode) => (
  <MotionConfig reducedMotion="always">{children}</MotionConfig>
);
const slider = () => screen.getByRole("slider", { name: "Volume" });
const knob = () => slider().querySelector<HTMLElement>("span[aria-hidden]") as HTMLElement;

describe("US-MOT-64 Dial", () => {
  it("is a slider with aria-valuenow and the readout as its value text", async () => {
    const { container } = render(<Dial min={0} max={100} defaultValue={40} unit="%" />);
    expect(slider()).toHaveAttribute("aria-valuenow", "40");
    expect(slider()).toHaveAttribute("aria-valuemin", "0");
    expect(slider()).toHaveAttribute("aria-valuemax", "100");
    expect(slider()).toHaveAttribute("aria-valuetext", "40%");
    expect(screen.getByTestId("dial-readout")).toHaveTextContent("40%");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("turns the knob and changes the readout with the arrow keys, Page keys, Home and End", async () => {
    render(still(<Dial defaultValue={40} />));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuenow", "42");
    await userEvent.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuenow", "41");
    await userEvent.keyboard("{PageUp}");
    expect(slider()).toHaveAttribute("aria-valuenow", "51");
    await userEvent.keyboard("{End}");
    expect(slider()).toHaveAttribute("aria-valuenow", "100");
    // 100 sits at the end of the 270° sweep.
    expect(knob().style.transform).toBe("rotate(135deg)");
    await userEvent.keyboard("{Home}");
    expect(knob().style.transform).toBe("rotate(-135deg)");
    expect(screen.getByTestId("dial-readout")).toHaveTextContent("0");
  });

  it("moves in steps", async () => {
    const onValueChange = vi.fn();
    render(still(<Dial step={5} defaultValue={40} onValueChange={onValueChange} />));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenCalledWith(45);
  });

  it("turns when dragged round, the short way across the bottom gap", () => {
    render(still(<Dial defaultValue={50} />));
    const face = slider();
    face.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      right: 100,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON() {},
    });
    // From the top (50) a quarter turn clockwise to the right: 50 + 90/270 of the range.
    fireEvent.pointerDown(face, {
      pointerId: 1,
      clientX: 50,
      clientY: 0,
      button: 0,
      pointerType: "mouse",
    });
    fireEvent.pointerMove(face, { pointerId: 1, clientX: 100, clientY: 50 });
    expect(face).toHaveAttribute("aria-valuenow", "83");
    // On round past the end, it stays at the top of the range.
    fireEvent.pointerMove(face, { pointerId: 1, clientX: 50, clientY: 100 });
    fireEvent.pointerMove(face, { pointerId: 1, clientX: 0, clientY: 60 });
    expect(face).toHaveAttribute("aria-valuenow", "100");
    fireEvent.pointerUp(face, { pointerId: 1 });
  });

  it("fills an arc in the accent behind the knob with trail on", () => {
    const { container, rerender } = render(still(<Dial defaultValue={25} />));
    expect(container.querySelector("path[pathLength]")).toBeNull();
    rerender(still(<Dial defaultValue={25} trail />));
    const trail = container.querySelector<SVGPathElement>("path[pathLength]");
    expect(trail?.style.strokeDashoffset).toBe("0.75");
    expect(
      container.querySelector<HTMLElement>("[data-slot=dial]")?.style.getPropertyValue("--k-trail"),
    ).toBe("var(--accent)");
  });

  it("jumps to its value with reduced motion, and lowers with Right in right-to-left", async () => {
    render(<div dir="rtl">{still(<Dial defaultValue={40} />)}</div>);
    slider().style.direction = "rtl";
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(slider()).toHaveAttribute("aria-valuenow", "39");
    expect(Number.parseFloat(knob().style.transform.slice(7))).toBeCloseTo(-135 + 0.39 * 270);
  });
});
