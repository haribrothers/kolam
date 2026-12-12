import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { NativeSelect } from ".";

function Country(props: Parameters<typeof NativeSelect>[0]) {
  return (
    <NativeSelect aria-label="Country" name="country" defaultValue="" {...props}>
      <option value="" disabled>
        Choose a country
      </option>
      <option value="in">India</option>
      <option value="ie">Ireland</option>
    </NativeSelect>
  );
}

describe("US-CMP-08 NativeSelect", () => {
  it("is the browser's own select, rendered on the server with its name and options", () => {
    const html = renderToString(<Country />);
    expect(html).toMatch(/<select[^>]*name="country"/);
    expect(html).toContain('<option value="in">India</option>');
    // Nothing on the server depends on script: no hidden inputs, no client-only markup.
    expect(html).not.toMatch(/type="hidden"/);
  });

  it("submits its value with the form", async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Address">
        <Country />
      </form>,
    );
    await user.selectOptions(screen.getByRole("combobox", { name: "Country" }), "India");
    const data = new FormData(screen.getByRole("form", { name: "Address" }) as HTMLFormElement);
    expect(data.get("country")).toBe("in");
  });

  it('shows "Pick a country" when a required select is submitted empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Country required errorMessage="Pick a country" />
        <button type="submit">Save</button>
      </form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    const select = screen.getByRole("combobox", { name: "Country" });
    expect(screen.getByText("Pick a country")).toBeInTheDocument();
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Pick a country");
    expect(select).toHaveFocus();

    await user.selectOptions(select, "Ireland");
    expect(screen.queryByText("Pick a country")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("shows the invalid state with its message when invalid", () => {
    render(<Country invalid errorMessage="Pick a country" />);
    const select = screen.getByRole("combobox", { name: "Country" });
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select.className).toMatch(/aria-invalid:border-danger/);
    expect(select).toHaveAccessibleDescription("Pick a country");
  });

  it("uses each size's control height and passes className to the root", () => {
    const { container, rerender } = render(<Country size="sm" className="extra" />);
    expect(screen.getByRole("combobox").className).toMatch(/\bh-control-sm\b/);
    expect(container.firstElementChild).toHaveClass("extra");
    rerender(<Country size="lg" />);
    expect(screen.getByRole("combobox").className).toMatch(/\bh-control-lg\b/);
  });

  it("can be disabled", () => {
    render(<Country disabled />);
    expect(screen.getByRole("combobox", { name: "Country" })).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Country />
        <Country aria-label="Billing country" invalid errorMessage="Pick a country" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe.each(eachPrimitive(fieldImplementations))(
  "NativeSelect in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("rests the label on the placeholder option and rises it once a country is chosen (D-204)", async () => {
      const { container } = render(
        wrap(
          <Field label="Country" labelPlacement="floating">
            <NativeSelect defaultValue="">
              <option value="" disabled>
                Choose a country
              </option>
              <option value="in">India</option>
              <option value="lk">Sri Lanka</option>
            </NativeSelect>
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      const select = screen.getByRole("combobox", { name: "Country" }) as HTMLSelectElement;
      expect(label).toHaveAttribute("for", select.id);
      expect(box.className).toContain("[&_select]:pt-4");
      // The placeholder option's text hides while the label rests on it.
      expect(box.className).toContain(
        "[&_select:not(:focus):has(option[value='']:checked)]:text-transparent",
      );
      expect(label.className).toContain(
        "group-has-[select:not([aria-hidden=true])_option:checked:not([value=''])]/float:top-1.5",
      );
      expect(select.value).toBe("");
      expect(box).not.toHaveAttribute("data-filled");
      await userEvent.selectOptions(select, "in");
      expect(select.value).toBe("in");
      expect(box).toHaveAttribute("data-filled");
    });
  },
);
