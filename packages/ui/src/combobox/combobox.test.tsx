import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { Combobox, implementations } from ".";

// jsdom lacks the scrolling method the popup calls.
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
});

const countries = [
  "Australia",
  "Brazil",
  "British Indian Ocean",
  "Canada",
  "Iceland",
  "India",
  "Indonesia",
  "Ireland",
].map((label) => ({ value: label.toLowerCase().replaceAll(" ", "-"), label }));

const frameworks = ["React", "Tailwind", "Vue", "Svelte"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

it("renders the Base UI combobox when Radix is picked", () => {
  render(
    <PrimitivesProvider value="radix">
      <Combobox items={countries} aria-label="Country" />
    </PrimitivesProvider>,
  );
  expect(screen.getByRole("combobox", { name: "Country" })).toBeInTheDocument();
});

// Combobox is Base UI only, so the suite runs once.
describe.each(eachPrimitive(implementations))("US-CMP-09 Combobox (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it('lists every label containing "Ind", whatever the case', async () => {
    const user = userEvent.setup();
    renderIn(<Combobox items={countries} aria-label="Country" />);
    await user.type(screen.getByRole("combobox", { name: "Country" }), "Ind");
    const listbox = await screen.findByRole("listbox");
    const options = within(listbox)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(options).toEqual(["British Indian Ocean", "India", "Indonesia"]);
    // The typed text is shown in bold inside each label.
    expect(within(listbox).getAllByText("Ind", { selector: "mark" })).toHaveLength(3);
  });

  it("announces the number of results politely", async () => {
    const user = userEvent.setup();
    renderIn(<Combobox items={countries} aria-label="Country" />);
    await user.type(screen.getByRole("combobox", { name: "Country" }), "Ind");
    const count = await screen.findByText("3 results");
    const status = count.closest("[role=status]");
    expect(status).toHaveAttribute("aria-live", "polite");
    await user.type(screen.getByRole("combobox", { name: "Country" }), "o");
    await waitFor(() => expect(status).toHaveTextContent("1 result"));
  });

  it("shows the empty message with the typed text when nothing matches", async () => {
    const user = userEvent.setup();
    renderIn(
      <Combobox
        items={countries}
        aria-label="Country"
        emptyMessage={'No countries match "{query}"'}
      />,
    );
    await user.type(screen.getByRole("combobox", { name: "Country" }), "Narnia");
    expect(await screen.findByText('No countries match "Narnia"')).toBeVisible();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("picks an item with Down and Enter, and submits its value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(
      <form aria-label="Address">
        <Combobox
          items={countries}
          aria-label="Country"
          name="country"
          onValueChange={onValueChange}
        />
      </form>,
    );
    const input = screen.getByRole("combobox", { name: "Country" });
    await user.type(input, "indo");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("indonesia");
    await waitFor(() => expect(input).toHaveValue("Indonesia"));
    const data = new FormData(screen.getByRole("form", { name: "Address" }) as HTMLFormElement);
    expect(data.get("country")).toBe("indonesia");
  });

  it("removes the last chip with Backspace in the empty input", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(
      <Combobox
        items={frameworks}
        multiple
        defaultValue={["react", "tailwind"]}
        aria-label="Frameworks"
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByLabelText("React")).toBeInTheDocument();
    expect(screen.getByLabelText("Tailwind")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Frameworks" }));
    await user.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(["react"]);
    await waitFor(() => expect(screen.queryByLabelText("Tailwind")).toBeNull());
    expect(screen.getByLabelText("React")).toBeInTheDocument();
  });

  it("adds a chip for each item picked when multiple", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(
      <Combobox
        items={frameworks}
        multiple
        aria-label="Frameworks"
        onValueChange={onValueChange}
      />,
    );
    await user.type(screen.getByRole("combobox", { name: "Frameworks" }), "vu");
    await user.click(await screen.findByRole("option", { name: "Vue" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["vue"]);
    expect(screen.getByLabelText("Vue")).toBeInTheDocument();
  });

  it("offers to create an item from the typed text when creatable", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onCreate = vi.fn();
    renderIn(
      <Combobox
        items={frameworks}
        multiple
        creatable
        aria-label="Frameworks"
        onValueChange={onValueChange}
        onCreate={onCreate}
      />,
    );
    await user.type(screen.getByRole("combobox", { name: "Frameworks" }), "Solid");
    await user.click(await screen.findByRole("option", { name: 'Create "Solid"' }));
    expect(onCreate).toHaveBeenCalledWith("Solid");
    expect(onValueChange).toHaveBeenLastCalledWith(["Solid"]);
    expect(screen.getByLabelText("Solid")).toBeInTheDocument();
  });

  it("doesn't offer to create a label that already exists", async () => {
    const user = userEvent.setup();
    renderIn(<Combobox items={frameworks} creatable aria-label="Framework" />);
    await user.type(screen.getByRole("combobox", { name: "Framework" }), "vue");
    await screen.findByRole("option", { name: "Vue" });
    expect(screen.queryByRole("option", { name: /Create/ })).toBeNull();
  });

  it("shows the invalid state and can be disabled", () => {
    renderIn(
      <>
        <Combobox items={countries} aria-label="Country" invalid />
        <Combobox items={countries} aria-label="Region" disabled />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("combobox", { name: "Region" })).toBeDisabled();
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(
      <>
        <Combobox items={countries} aria-label="Country" />
        <Combobox items={frameworks} multiple defaultValue={["react"]} aria-label="Frameworks" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
    await user.type(screen.getByRole("combobox", { name: "Country" }), "Ind");
    await screen.findByRole("listbox");
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});

describe.each(eachPrimitive(fieldImplementations))(
  "Combobox in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    it("names the input with the floating label and raises it for a chosen chip (D-204)", () => {
      const items = [
        { value: "react", label: "React" },
        { value: "vue", label: "Vue" },
      ];
      const { container } = render(
        wrap(
          <>
            <Field label="Framework" labelPlacement="floating">
              <Combobox items={items} />
            </Field>
            <Field label="Frameworks" labelPlacement="floating">
              <Combobox items={items} multiple defaultValue={["react"]} />
            </Field>
          </>,
        ),
      );
      const [single, multiple] = [
        ...container.querySelectorAll<HTMLElement>("[data-slot=field-float]"),
      ];
      const input = screen.getByRole("combobox", { name: "Framework" });
      expect(single?.querySelector("label")).toHaveAttribute("for", input.id);
      expect(input).toHaveAttribute("placeholder", " ");
      // Chips sit below the risen label, and a chip raises it.
      expect(multiple?.querySelector("[data-slot=combobox-chips]")).not.toBeNull();
      expect(multiple?.querySelectorAll("[data-slot=combobox-chip]")).toHaveLength(1);
      expect(multiple?.className).toContain("[&_[data-slot=combobox-chips]]:pt-5");
      expect(multiple?.querySelector("label")?.className).toContain(
        "group-has-[[data-slot=combobox-chip]]/float:top-1.5",
      );
    });
  },
);
