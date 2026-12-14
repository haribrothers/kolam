import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { implementations, PhoneInput } from ".";

describe.each(eachPrimitive(implementations))("PhoneInput (%s)", (_name, PhoneInput) => {
  const trigger = () => screen.getByRole("combobox", { name: /^Country/ });

  it("formats an Indian number as it is typed and reports E.164", async () => {
    const onValueChange = vi.fn();
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Mobile" });
    await userEvent.type(input, "9876543210");
    expect(input).toHaveValue("98765 43210");
    expect(onValueChange).toHaveBeenLastCalledWith("+919876543210");
  });

  it("shows the country by code and dialling code, not a flag", () => {
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" />);
    expect(trigger()).toHaveTextContent("IN+91");
    expect(trigger()).toHaveAccessibleName("Country: India +91");
  });

  it("opens the country list with Enter and filters it by typing", async () => {
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" />);
    trigger().focus();
    await userEvent.keyboard("{Enter}");
    const search = await screen.findByRole("combobox", { name: "Search countries" });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard("In");
    await waitFor(() => {
      const names = screen.getAllByRole("option").map((option) => option.textContent);
      expect(names).toContain("India +91");
      expect(names).toContain("Indonesia +62");
      expect(names).not.toContain("Germany +49");
    });
  });

  it("switches the dialling code when another country is picked", async () => {
    const onValueChange = vi.fn();
    render(
      <PhoneInput
        aria-label="Mobile"
        defaultCountry="IN"
        defaultValue="+919876543210"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(trigger());
    const search = await screen.findByRole("combobox", { name: "Search countries" });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.keyboard("Indonesia");
    await userEvent.click(await screen.findByRole("option", { name: "Indonesia +62" }));
    expect(onValueChange).toHaveBeenLastCalledWith("+629876543210");
    expect(trigger()).toHaveAccessibleName("Country: Indonesia +62");
  });

  it("says how many digits an Indian number has when the field loses focus too short", async () => {
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" />);
    const input = screen.getByRole("textbox", { name: "Mobile" });
    await userEvent.type(input, "98765");
    expect(screen.queryByText("Indian numbers have 10 digits")).toBeNull();
    await userEvent.tab();
    expect(screen.getByText("Indian numbers have 10 digits")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Indian numbers have 10 digits");
    await userEvent.type(input, "43210");
    expect(screen.queryByText("Indian numbers have 10 digits")).toBeNull();
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("hides the country select when one country is fixed", () => {
    render(<PhoneInput aria-label="Mobile" countries={["IN"]} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("+91")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Mobile" })).toHaveAccessibleDescription(
      "India +91",
    );
  });

  it("offers only the listed countries", async () => {
    render(<PhoneInput aria-label="Mobile" countries={["IN", "ID", "IE"]} defaultCountry="IE" />);
    await userEvent.click(trigger());
    const names = (await screen.findAllByRole("option")).map((option) => option.textContent);
    expect(names).toEqual(["India +91", "Indonesia +62", "Ireland +353"]);
  });

  it("follows a controlled value and submits E.164 under its name", () => {
    const { rerender, container } = render(
      <PhoneInput aria-label="Mobile" name="phone" value="+919876543210" />,
    );
    const input = screen.getByRole("textbox", { name: "Mobile" });
    expect(input).toHaveValue("98765 43210");
    expect(trigger()).toHaveAccessibleName("Country: India +91");
    rerender(<PhoneInput aria-label="Mobile" name="phone" value="+12015550123" />);
    expect(input).toHaveValue("(201) 555-0123");
    expect(container.querySelector("input[name=phone]")).toHaveValue("+12015550123");
  });

  it("picks the country from a pasted international number", async () => {
    const onValueChange = vi.fn();
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Mobile" });
    input.focus();
    await userEvent.paste("+1 201 555 0123");
    expect(onValueChange).toHaveBeenLastCalledWith("+12015550123");
    expect(trigger()).toHaveAccessibleName("Country: United States +1");
  });

  it("shows a message passed in as error", () => {
    render(<PhoneInput aria-label="Mobile" defaultCountry="IN" error="Number already in use" />);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Number already in use");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <PhoneInput aria-label="Mobile" defaultCountry="IN" defaultValue="+9198765" />
        <PhoneInput aria-label="Fixed" countries={["IN"]} error="Indian numbers have 10 digits" />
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
  "PhoneInput in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("starts the label after the country button and keeps it up with a number (D-204)", () => {
      layOutFloating(84, 12);
      const { container } = render(
        wrap(
          <Field label="Mobile number" labelPlacement="floating">
            <PhoneInput defaultCountry="IN" />
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      const input = screen.getByRole("textbox", { name: "Mobile number" });
      expect(label).toHaveAttribute("for", input.id);
      expect(box.style.getPropertyValue("--field-float-start")).toBe("96px");
      expect(input).toHaveAttribute("placeholder", " ");
    });
  },
);
