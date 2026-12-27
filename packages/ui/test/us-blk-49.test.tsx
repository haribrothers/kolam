import { primitiveNames } from "@internal/testing";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../templates/landing/vite/routes";
import { openTemplate } from "./template-app";

const sections = [
  ["Features", "Everything your dashboard needs, nothing it doesn’t"],
  ["Pricing", "Simple pricing that grows with you"],
  ["Customers", "Teams that start from the same numbers"],
] as const;

let scrolled: ReturnType<typeof vi.fn>;
beforeEach(() => {
  scrolled = vi.fn();
  Element.prototype.scrollIntoView = scrolled as unknown as Element["scrollIntoView"];
});
afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

function lessMotion() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
}

describe.each(primitiveNames)("US-BLK-49 The landing page's header (%s)", (primitives) => {
  it("has the product, its links and both actions, and stays at the top", () => {
    openTemplate(routes, "/", primitives);
    const header = screen.getByRole("banner");
    for (const link of [
      "Lumen",
      "Features",
      "Pricing",
      "Customers",
      "Docs",
      "Sign in",
      "Start free",
    ]) {
      expect(within(header).getByRole("link", { name: link })).toBeInTheDocument();
    }
    expect(header).toHaveClass("sticky", "top-0", "bg-background/90");
    expect(header.className).toContain("blur(12px)");
  });

  it.each(sections)("scrolls to %s and moves the focus to its heading", async (link, heading) => {
    openTemplate(routes, "/", primitives);
    await userEvent.click(within(screen.getByRole("banner")).getByRole("link", { name: link }));
    expect(screen.getByRole("heading", { name: heading })).toHaveFocus();
    expect(scrolled).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
    expect(location.hash).toBe(`#${link.toLowerCase()}`);
  });

  it("jumps without smooth scrolling when less motion is asked for", async () => {
    lessMotion();
    openTemplate(routes, "/", primitives);
    await userEvent.click(
      within(screen.getByRole("banner")).getByRole("link", { name: "Pricing" }),
    );
    expect(scrolled).toHaveBeenCalled();
    for (const [options] of scrolled.mock.calls) {
      expect((options as ScrollIntoViewOptions).behavior).not.toBe("smooth");
    }
  });

  it("opens a sheet with every link from Open menu, and goes to the one picked", async () => {
    openTemplate(routes, "/", primitives);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Lumen" });
    expect(
      within(sheet)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Features", "Pricing", "Customers", "Docs", "Sign in"]);
    await userEvent.click(within(sheet).getByRole("link", { name: "Pricing" }));
    await vi.waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Simple pricing that grows with you" }),
      ).toHaveFocus(),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("starts the keyboard on Skip to content, which leads to the page", async () => {
    openTemplate(routes, "/", primitives);
    await userEvent.tab();
    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(skip).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(skip).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
  });
});
