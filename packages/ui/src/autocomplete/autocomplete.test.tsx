import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Autocomplete, implementations } from ".";

// jsdom lacks the scrolling method the popup calls.
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {};
});

const places = ["Marina Beach, Chennai", "Marine Drive, Mumbai", "Margao, Goa", "Kochi, Kerala"];
const suggest = (query: string) =>
  query ? places.filter((place) => place.toLowerCase().includes(query.toLowerCase())) : [];

it("renders the Base UI autocomplete when Radix is picked", () => {
  render(
    <PrimitivesProvider value="radix">
      <Autocomplete getSuggestions={suggest} aria-label="Place" />
    </PrimitivesProvider>,
  );
  expect(screen.getByRole("combobox", { name: "Place" })).toBeInTheDocument();
});

// Autocomplete is Base UI only, so the suite runs once.
describe.each(eachPrimitive(implementations))("US-CMP-09 Autocomplete (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("suggests values for the typed text", async () => {
    const user = userEvent.setup();
    renderIn(<Autocomplete getSuggestions={suggest} aria-label="Place" />);
    await user.type(screen.getByRole("combobox", { name: "Place" }), "Mar");
    await screen.findByRole("listbox");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Marina Beach, Chennai",
      "Marine Drive, Mumbai",
      "Margao, Goa",
    ]);
  });

  it("closes on Esc from the list and keeps the typed text as the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(
      <Autocomplete getSuggestions={suggest} aria-label="Place" onValueChange={onValueChange} />,
    );
    const input = screen.getByRole("combobox", { name: "Place" });
    await user.type(input, "Mar");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Marina Beach, Chennai" })).toHaveAttribute(
        "data-highlighted",
      ),
    );
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(input).toHaveValue("Mar");
    expect(onValueChange).toHaveBeenLastCalledWith("Mar");
  });

  it("accepts a suggestion with Down and Enter", async () => {
    const user = userEvent.setup();
    renderIn(<Autocomplete getSuggestions={suggest} aria-label="Place" />);
    const input = screen.getByRole("combobox", { name: "Place" });
    await user.type(input, "goa");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(input).toHaveValue("Margao, Goa"));
  });

  it("accepts text that isn't in the list, and submits it", async () => {
    const user = userEvent.setup();
    renderIn(
      <form aria-label="Address">
        <Autocomplete getSuggestions={suggest} aria-label="Place" name="place" />
      </form>,
    );
    await user.type(screen.getByRole("combobox", { name: "Place" }), "Studio 4, Indiranagar");
    const data = new FormData(screen.getByRole("form", { name: "Address" }) as HTMLFormElement);
    expect(data.get("place")).toBe("Studio 4, Indiranagar");
  });

  it('shows a "Searching…" row while async suggestions load', async () => {
    const user = userEvent.setup();
    let resolve: (list: string[]) => void = () => {};
    const getSuggestions = vi.fn(
      () =>
        new Promise<string[]>((done) => {
          resolve = done;
        }),
    );
    renderIn(<Autocomplete getSuggestions={getSuggestions} aria-label="Place" />);
    await user.type(screen.getByRole("combobox", { name: "Place" }), "K");
    expect(await screen.findByText("Searching…")).toBeVisible();
    await act(async () => resolve(["Kochi, Kerala"]));
    expect(await screen.findByRole("option", { name: "Kochi, Kerala" })).toBeInTheDocument();
    expect(screen.queryByText("Searching…")).toBeNull();
  });

  it("ignores an answer that arrives after newer text", async () => {
    const user = userEvent.setup();
    const pending: ((list: string[]) => void)[] = [];
    const getSuggestions = (_query: string) =>
      new Promise<string[]>((done) => {
        pending.push(done);
      });
    renderIn(<Autocomplete getSuggestions={getSuggestions} aria-label="Place" />);
    await user.type(screen.getByRole("combobox", { name: "Place" }), "Ko");
    await act(async () => pending[1]?.(["Kochi, Kerala"]));
    await act(async () => pending[0]?.(["Kolkata"]));
    expect(await screen.findByRole("option", { name: "Kochi, Kerala" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Kolkata" })).toBeNull();
  });

  it("shows the invalid state and can be disabled", () => {
    renderIn(
      <>
        <Autocomplete getSuggestions={suggest} aria-label="Place" invalid />
        <Autocomplete getSuggestions={suggest} aria-label="Venue" disabled />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "Place" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("combobox", { name: "Venue" })).toBeDisabled();
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Autocomplete getSuggestions={suggest} aria-label="Place" />);
    expect((await axe(container)).violations).toEqual([]);
    await user.type(screen.getByRole("combobox", { name: "Place" }), "Mar");
    await screen.findByRole("listbox");
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
