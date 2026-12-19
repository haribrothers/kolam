import { primitiveNames } from "@internal/testing";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Empty01 } from "../blocks/empty-01/empty-01";
import { Empty02, type Empty02Props, filtersInWords } from "../blocks/empty-02/empty-02";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const chips = () => screen.queryAllByRole("listitem").map((chip) => chip.textContent);
const hint = () =>
  document.querySelector("[data-slot=empty-state-description]")?.textContent ?? null;

describe.each(primitiveNames)("US-BLK-36 Empty states (%s)", (name) => {
  const draw = (block: React.ReactNode) =>
    render(<PrimitivesProvider value={name}>{block}</PrimitivesProvider>);
  const results = (props: Empty02Props = {}) => draw(<Empty02 {...props} />);

  it("empty-01 has the started kolam, why it is empty and two ways to begin", async () => {
    const onAction = vi.fn();
    const onSecondaryAction = vi.fn();
    const { container } = draw(<Empty01 {...{ onAction, onSecondaryAction }} />);
    expect(container.querySelector("[data-slot=kolam-pattern][data-unfinished]")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("No dashboards yet");
    expect(hint()).toBe(
      "Dashboards pull your key numbers into one place. Start from a template or build your own.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Create dashboard" }));
    await userEvent.click(screen.getByRole("button", { name: "Browse templates" }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(onSecondaryAction).toHaveBeenCalledOnce();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("empty-01 shows only what is passed once it has a title of its own", () => {
    draw(<Empty01 title="No reports yet" />);
    expect(screen.getByRole("heading")).toHaveTextContent("No reports yet");
    expect(screen.queryByRole("button")).toBeNull();
    expect(hint()).toBeNull();
  });

  it("empty-02 says what wasn't found, with the filters that are on and what to try", async () => {
    const { container } = results();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("refnds");
    expect(chips()).toEqual(["Status: Paid", "Last 7 days"]);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("No results for “refnds”");
    expect(hint()).toBe(
      "Did you mean refunds? You can also clear the two filters to search everything.",
    );
    expect((await axe(container)).violations).toEqual([]);
  });

  it("empty-02 searches for the suggestion when it is picked", async () => {
    const onQueryChange = vi.fn();
    results({ onQueryChange });
    await userEvent.click(screen.getByRole("button", { name: "refunds" }));
    expect(onQueryChange).toHaveBeenCalledExactlyOnceWith("refunds");
    // What is already searched for is no suggestion.
    expect(hint()).toBe("You can clear the two filters to search everything.");
  });

  it("empty-02 clears every filter at once", async () => {
    const onClearFilters = vi.fn();
    results({ onClearFilters });
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClearFilters).toHaveBeenCalledOnce();
    expect(chips()).toEqual([]);
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(hint()?.trim()).toBe("Did you mean refunds?");
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("empty-02 speaks of one filter, and of none, as each chip is removed", async () => {
    const onFiltersChange = vi.fn();
    results({ onFiltersChange });
    await userEvent.click(screen.getByRole("button", { name: "Remove Status: Paid" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith(["Last 7 days"]);
    expect(hint()).toBe(
      "Did you mean refunds? You can also clear the filter to search everything.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove Last 7 days" }));
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(hint()).not.toContain("clear");
  });

  it("empty-02 has no Did you mean without a suggestion, and follows the query it is given", () => {
    const { rerender } = results({ query: "tax", filters: ["2026"] });
    expect(hint()).toBe("You can clear the filter to search everything.");
    rerender(
      <PrimitivesProvider value={name}>
        <Empty02 query="vat" />
      </PrimitivesProvider>,
    );
    expect(screen.getByRole("heading")).toHaveTextContent("No results for “vat”");
    expect(chips()).toEqual([]);
    expect(hint()).toBeNull();
  });
});

describe("US-BLK-36 Their words and files", () => {
  it("counts the filters in words", () => {
    expect([1, 2, 9, 12].map(filtersInWords)).toEqual([
      "the filter",
      "the two filters",
      "the nine filters",
      "the 12 filters",
    ]);
  });

  it("list the components their files import", async () => {
    await expectUsesMatchImports("empty-01", ["empty-01.tsx"], []);
    await expectUsesMatchImports("empty-02", ["empty-02.tsx"], []);
  });
});
