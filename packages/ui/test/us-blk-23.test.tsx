import { primitiveNames } from "@internal/testing";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Footer02, type Footer02Props } from "../blocks/footer-02/footer-02";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

describe.each(primitiveNames)("US-BLK-23 Footer with a newsletter form (%s)", (name) => {
  const show = (props: Footer02Props = {}) =>
    render(
      <PrimitivesProvider value={name}>
        <Footer02 {...props} />
      </PrimitivesProvider>,
    );
  const email = () => screen.getByRole("textbox", { name: "Email" });
  const subscribe = () => userEvent.click(screen.getByRole("button", { name: "Subscribe" }));

  it("shows the brand, the newsletter and four named columns of links, in a footer landmark", () => {
    show();
    const footer = within(screen.getByRole("contentinfo"));
    expect(footer.getByText("Lumen")).toBeVisible();
    expect(footer.getByText("Product notes, once a month.")).toBeVisible();
    expect(email()).toHaveAttribute("type", "email");
    const nav = within(footer.getByRole("navigation", { name: "Footer" }));
    expect(nav.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Product",
      "Company",
      "Resources",
      "Legal",
    ]);
    expect(nav.getAllByRole("link")).toHaveLength(16);
  });

  it("asks for a real address, and calls nothing, when the email is invalid", async () => {
    const onSubscribe = vi.fn();
    show({ onSubscribe });
    for (const wrong of ["", "ana", "ana@northwind"]) {
      await userEvent.clear(email());
      if (wrong) await userEvent.type(email(), wrong);
      await subscribe();
      expect(email()).toHaveAccessibleDescription("Enter an email address like name@company.com.");
      expect(email()).toBeInvalid();
      expect(email()).toHaveFocus();
    }
    expect(onSubscribe).not.toHaveBeenCalled();
    await userEvent.type(email(), "x");
    expect(email()).not.toBeInvalid();
  });

  it("calls onSubscribe and replaces the form with the thanks, which takes the focus", async () => {
    const onSubscribe = vi.fn();
    show({ onSubscribe });
    await userEvent.type(email(), " ana@northwindlabs.example {Enter}");
    const thanks = await screen.findByText("Thanks. Check your inbox to confirm.");
    expect(onSubscribe.mock.calls).toEqual([["ana@northwindlabs.example"]]);
    expect(thanks).toHaveFocus();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("waits for a promise before it says thanks", async () => {
    let finish = () => {};
    const onSubscribe = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    show({ onSubscribe });
    await userEvent.type(email(), "ana@northwindlabs.example");
    await subscribe();
    expect(screen.getByRole("button", { name: "Subscribe" })).toHaveAttribute("aria-busy", "true");
    await userEvent.type(email(), "{Enter}");
    expect(onSubscribe).toHaveBeenCalledOnce();
    finish();
    expect(await screen.findByText(/^Thanks\./)).toBeVisible();
  });

  it("shows the company, the status with a success dot, and the legal links", () => {
    const { container } = show();
    expect(screen.getByText("© 2026 Lumen Analytics, Inc.")).toBeVisible();
    const dot = container.querySelector("[data-slot=footer-02-status-dot]");
    expect(dot).toHaveClass("bg-success");
    expect(dot?.parentElement).toHaveTextContent("All systems normal");
    const outside = screen.getAllByRole("link").filter((link) => !link.closest("nav"));
    expect(outside.map((link) => link.textContent)).toEqual(["Privacy", "Terms"]);
  });

  it("hides the status you leave out", () => {
    show({ brand: "Mitti", copyright: "© Mitti" });
    expect(screen.getByText("Mitti")).toBeVisible();
    expect(screen.queryByText("All systems normal")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-23 footer-02 as a registry block", () => {
  it("uses every component it imports and nothing else", () =>
    expectUsesMatchImports("footer-02", ["footer-02.tsx"], []));
});
