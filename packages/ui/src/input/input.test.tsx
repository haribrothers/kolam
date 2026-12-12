import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { Input, implementations } from ".";

afterEach(() => vi.restoreAllMocks());

describe.each(eachPrimitive(implementations))("Input (%s)", (_name, Input) => {
  it("is a textbox that takes typing and passes props to the input", async () => {
    const onChange = vi.fn();
    render(<Input aria-label="Display name" name="name" onChange={onChange} />);
    const input = screen.getByRole("textbox", { name: "Display name" });
    expect(input).toHaveAttribute("name", "name");
    await userEvent.type(input, "Maya");
    expect(input).toHaveValue("Maya");
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it("is 32, 38 or 44 px tall through the control height tokens", () => {
    const { rerender } = render(<Input aria-label="Name" size="sm" />);
    expect(screen.getByRole("textbox").className).toMatch(/\bh-control-sm\b/);
    rerender(<Input aria-label="Name" />);
    expect(screen.getByRole("textbox").className).toMatch(/\bh-control\b/);
    rerender(<Input aria-label="Name" size="lg" />);
    expect(screen.getByRole("textbox").className).toMatch(/\bh-control-lg\b/);
  });

  it("uses the ring border and focus halo on focus, and the danger border when invalid", () => {
    render(<Input aria-label="Work email" invalid />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.className).toMatch(/focus:border-ring/);
    expect(input.className).toContain(
      "focus:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
    );
    expect(input.className).toMatch(/aria-invalid:border-danger/);
    expect(input.className).toContain(
      "aria-invalid:[--tw-ring-shadow:var(--field-invalid-halo,var(--invalid-halo))]",
    );
  });

  it("clears a search field with Esc", async () => {
    const onChange = vi.fn();
    render(<Input type="search" aria-label="Search" defaultValue="cards" onChange={onChange} />);
    const input = screen.getByRole("searchbox", { name: "Search" });
    input.focus();
    await userEvent.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("clears a controlled search field with Esc through onChange", async () => {
    function Controlled() {
      const [value, setValue] = useState("cards");
      return (
        <Input
          type="search"
          aria-label="Search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole("searchbox");
    input.focus();
    await userEvent.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("leaves Esc alone on other types and on an empty search", async () => {
    const outer = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: listens for the Esc that passes through
      <div onKeyDown={(event) => outer(event.key)}>
        <Input aria-label="Name" defaultValue="Maya" />
        <Input type="search" aria-label="Search" />
      </div>,
    );
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("textbox")).toHaveValue("Maya");
    screen.getByRole("searchbox").focus();
    await userEvent.keyboard("{Escape}");
    expect(outer).toHaveBeenCalledTimes(2);
  });

  it("shows a Clear button while there is a value", async () => {
    render(<Input aria-label="Name" clearable />);
    const input = screen.getByRole("textbox");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await userEvent.type(input, "Maya");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("reveals a password, and the button's label becomes Hide password", async () => {
    const { container } = render(<Input type="password" aria-label="Password" />);
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveFocus();
    await userEvent.click(hide);
    expect(input).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Show password" })).toBeInTheDocument();
  });

  it("warns in development when there is no Label or aria-label", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Input placeholder="you@company.com" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("placeholders are not labels"));
  });

  it("does not warn with an aria-label or a label element", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <Input aria-label="Search" />
        <label htmlFor="email">Email</label>
        <Input id="email" />
      </>,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("renders start and end content inside the field", () => {
    render(<Input aria-label="Search" start={<span>S</span>} end={<kbd>K</kbd>} />);
    const input = screen.getByRole("textbox");
    expect(input.className).toMatch(/\bps-9\b/);
    expect(input.closest("[data-slot=input]")).toHaveTextContent("SK");
  });

  it("can be disabled", () => {
    render(<Input aria-label="Team ID" defaultValue="acme-7c1" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Input aria-label="Email" placeholder="you@company.com" />
        <Input aria-label="Search" type="search" clearable defaultValue="cards" />
        <Input aria-label="Password" type="password" />
        <Input aria-label="Work email" invalid defaultValue="maya@" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

/**
 * Lays a floating field out as a browser would: the box 320 px wide, the control's text entry
 * starting `start` px in, with `padding` px of its own padding.
 */
function layOutFloating(start: number, padding = 0) {
  const style = window.getComputedStyle;
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const computed = style(element, pseudo);
    if (!(element as Element).matches("input, textarea, select")) return computed;
    Object.defineProperty(computed, "paddingLeft", { value: `${padding}px` });
    return computed;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const left = this.matches("input, textarea, select") ? start : 0;
    return {
      left,
      right: 320,
      top: 0,
      bottom: 54,
      width: 320 - left,
      height: 54,
      x: left,
      y: 0,
    } as DOMRect;
  });
}

describe.each(eachPrimitive(fieldImplementations))(
  "Input in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("starts the label at the control's padding and after a start icon (D-204)", () => {
      layOutFloating(0, 12);
      const { container } = render(
        wrap(
          <Field label="Email" labelPlacement="floating">
            <Input type="email" />
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      expect(label).toHaveAttribute("for", screen.getByRole("textbox", { name: "Email" }).id);
      expect(box.style.getPropertyValue("--field-float-start")).toBe("");
      expect(label.className).toContain(
        "max-w-[calc(100%-var(--field-float-start,0.75rem)-0.75rem)]",
      );
    });
  },
);
