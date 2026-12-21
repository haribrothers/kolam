import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen } from "../../test/effects";
import { ArcInput } from ".";

/** Makes the screen wide or narrow, and asks for reduced motion or not. */
function screenIs({ wide, reduce = false }: { wide: boolean; reduce?: boolean }) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (query === "(min-width: 640px)" && wide) ||
      (query === "(prefers-reduced-motion: reduce)" && reduce),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

afterEach(() => observeScreen.reset());

describe("US-MOT-64 ArcInput", () => {
  it("is a real text field named by its label, with the curved drawing hidden from screen readers", async () => {
    screenIs({ wide: true });
    const { container } = render(<ArcInput />);
    const field = screen.getByRole("textbox", { name: "Your name" });
    expect(field.tagName).toBe("INPUT");
    expect(container.querySelector("[data-slot=arc-input]")).not.toHaveAttribute("data-straight");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("draws the typed text along the arc as it is typed", () => {
    screenIs({ wide: true });
    const typed = vi.fn();
    const { container } = render(<ArcInput onChange={typed} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Meena" } });
    expect(typed).toHaveBeenCalledOnce();
    expect(container.querySelector("textPath")).toHaveTextContent("Meena");
  });

  it("bows up for an arch and down for a smile", () => {
    screenIs({ wide: true });
    const { container, rerender } = render(<ArcInput />);
    const arc = () => container.querySelector("defs path")?.getAttribute("d") ?? "";
    const arch = arc();
    rerender(<ArcInput bend="smile" />);
    const smile = arc();
    const controlY = (d: string) => Number(d.split("Q")[1]?.split(" ")[1]);
    const endY = (d: string) => Number(d.split(" ").at(-1));
    expect(controlY(arch)).toBeLessThan(endY(arch));
    expect(controlY(smile)).toBeGreaterThan(endY(smile));
  });

  it("is a straight field under 640 px wide", () => {
    screenIs({ wide: false });
    const { container } = render(<ArcInput defaultValue="Kavya" />);
    expect(container.querySelector("[data-slot=arc-input]")).toHaveAttribute("data-straight", "");
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("Kavya");
  });

  it("is a straight field with reduced motion", () => {
    screenIs({ wide: true, reduce: true });
    const { container } = render(<ArcInput />);
    expect(container.querySelector("[data-slot=arc-input]")).toHaveAttribute("data-straight", "");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("keeps what was typed when it turns straight", () => {
    screenIs({ wide: true });
    const { rerender } = render(<ArcInput />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Aru" } });
    rerender(<ArcInput curve={0} />);
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("Aru");
  });
});
