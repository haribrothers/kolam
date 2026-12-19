import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { InputGroup } from ".";

describe("US-CMP-05 InputGroup", () => {
  it('includes a currency addon in the accessible name ("₹ … per month")', () => {
    render(
      <>
        <label htmlFor="price">Monthly price</label>
        <InputGroup id="price" start="₹" end="per month" startInName endInName />
      </>,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Monthly price ₹ per month");
  });

  it("adds a meaningful addon to an aria-label too", () => {
    render(<InputGroup aria-label="Price" start="₹" startInName />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleName("Price ₹");
  });

  it('keeps decorative addons ("https://", ".dev") out of the name', () => {
    render(
      <>
        <label htmlFor="site">Website</label>
        <InputGroup id="site" start="https://" end=".dev" defaultValue="acme" />
      </>,
    );
    const input = screen.getByRole("textbox");
    expect(input).toHaveAccessibleName("Website");
    expect(screen.getByText("https://")).toBeVisible();
    expect(screen.getByText(".dev")).toBeVisible();
  });

  it("reaches the input first, then the attached button", async () => {
    render(
      <InputGroup
        aria-label="Email"
        type="email"
        end={
          <button type="button" className="bg-primary px-4 text-primary-foreground">
            Invite
          </button>
        }
      />,
    );
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Invite" })).toHaveFocus();
  });

  it("sizes as sm, md or lg and passes typing through to the input", async () => {
    const { rerender } = render(<InputGroup aria-label="Site" size="sm" />);
    expect(screen.getByRole("textbox").parentElement?.className).toMatch(/\bh-control-sm\b/);
    rerender(<InputGroup aria-label="Site" size="lg" />);
    expect(screen.getByRole("textbox").parentElement?.className).toMatch(/\bh-control-lg\b/);
    await userEvent.type(screen.getByRole("textbox"), "acme");
    expect(screen.getByRole("textbox")).toHaveValue("acme");
  });

  it("marks the input invalid and shows the danger border on the group", () => {
    render(<InputGroup aria-label="Site" start="https://" invalid />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.parentElement?.className).toMatch(/has-aria-invalid:border-danger/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <label htmlFor="axe-site">Website</label>
        <InputGroup id="axe-site" start="https://" end=".dev" />
        <label htmlFor="axe-price">Monthly price</label>
        <InputGroup id="axe-price" start="₹" end="per month" startInName endInName />
        <InputGroup
          aria-label="Email"
          end={
            <button type="button" className="bg-primary text-primary-foreground">
              Invite
            </button>
          }
        />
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
  "InputGroup in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("starts the label after the start addon, resting and risen (D-204)", () => {
      layOutFloating(72, 8);
      const { container } = render(
        wrap(
          <Field label="Website" labelPlacement="floating">
            <InputGroup start="https://" end=".dev" />
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      expect(label).toHaveAttribute("for", screen.getByRole("textbox", { name: "Website" }).id);
      expect(box.style.getPropertyValue("--field-float-start")).toBe("80px");
      expect(label.className).toContain("start-[var(--field-float-start,0.75rem)]");
      // Rising changes only top and scale, so it rises in the same place.
      expect(label.className).toContain("group-focus-within/float:top-1.5");
      expect(label.className).not.toMatch(/group-[^\s]*:start-/);
    });

    it("starts the label at the control's padding with no start addon (D-204)", () => {
      layOutFloating(0, 12);
      const { container } = render(
        wrap(
          <Field label="Price" labelPlacement="floating">
            <InputGroup end="per month" />
          </Field>,
        ),
      );
      const { box } = floatOf(container);
      expect(box.style.getPropertyValue("--field-float-start")).toBe("");
    });
  },
);

describe("US-BLK-36 what a search field needs", () => {
  it("gives its input to the ref it is passed", () => {
    const field = { current: null as HTMLInputElement | null };
    render(<InputGroup ref={field} aria-label="Search" />);
    expect(field.current).toBe(screen.getByRole("textbox", { name: "Search" }));
  });
});
