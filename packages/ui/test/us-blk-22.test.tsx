import { primitiveNames } from "@internal/testing";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Faq01, type Faq01Props } from "../blocks/faq-01/faq-01";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const open = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-expanded") === "true")
    .map((button) => button.textContent);

describe.each(primitiveNames)("US-BLK-22 Two-column FAQ accordion (%s)", (name) => {
  const show = (props: Faq01Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Faq01 {...props} />
      </PrimitivesProvider>,
    );

  it("shows the heading and a sentence with a link to support", () => {
    show();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Questions, answered");
    const link = screen.getByRole("link", { name: "Write to support" });
    expect(link.parentElement).toHaveTextContent(
      "Can’t find what you need? Write to support and a person replies within a day.",
    );
  });

  it("starts with the first question open and the others closed", () => {
    show();
    const questions = screen.getAllByRole("button");
    expect(questions).toHaveLength(5);
    for (const question of questions) expect(question).toHaveAttribute("aria-expanded");
    expect(open()).toEqual(["Can I change plans later?"]);
    expect(screen.getByText(/^Yes\. Upgrade or downgrade any time/)).toBeVisible();
  });

  it("closes the open question when another opens, whose button controls its answer", async () => {
    show();
    const second = screen.getByRole("button", { name: "Where is my data stored?" });
    await userEvent.click(second);
    expect(open()).toEqual(["Where is my data stored?"]);
    const answer = await screen.findByText(/^In the region you pick/);
    const region = document.getElementById(second.getAttribute("aria-controls") ?? "");
    expect(region).toContainElement(answer);
    expect(region).toHaveAttribute("role", "region");
    await userEvent.click(second);
    await waitFor(() => expect(open()).toEqual([]));
  });

  it("renders nothing without questions, and only what you pass", () => {
    const { container, rerender } = show({ items: [] });
    expect(container).toBeEmptyDOMElement();
    rerender(<Faq01 items={[{ question: "Is it free?", answer: "Yes." }]} title="FAQ" />);
    expect(screen.getByRole("button")).toHaveTextContent("Is it free?");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-22 faq-01 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("faq-01", ["faq-01.tsx"], []));
});
