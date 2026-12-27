import { primitiveNames } from "@internal/testing";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { routes } from "../templates/dashboard/vite/routes";
import { openTemplate } from "./template-app";

beforeAll(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => localStorage.clear());

describe.each(primitiveNames)("US-BLK-35 The dashboard's settings (%s)", (primitives) => {
  it("lists the account's pages under a way back to Lumen", () => {
    openTemplate(routes, "/settings/appearance", primitives);
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(within(nav).getByRole("link", { name: "Back to Lumen" })).toHaveAttribute("href", "/");
    expect(within(nav).getByText("Account")).toBeVisible();
    const pages = within(nav)
      .getAllByRole("link")
      .map((link) => link.textContent)
      .filter((name) => name !== "Back to Lumen");
    expect(pages).toEqual(["Profile", "Notifications", "Appearance", "Security"]);
    expect(screen.getByRole("heading", { level: 1, name: "Appearance" })).toBeVisible();
  });

  it.each(["Profile", "Notifications", "Security"])(
    "opens %s as a page with its name and a place for its settings",
    async (name) => {
      const { router } = openTemplate(routes, "/settings/appearance", primitives);
      await userEvent.click(screen.getByRole("link", { name }));
      expect(await screen.findByRole("heading", { level: 1, name })).toBeVisible();
      expect(screen.getByText("Add this page’s settings here.")).toBeVisible();
      expect(screen.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
      expect(router.state.location.pathname).toBe(`/settings/${name.toLowerCase()}`);
    },
  );

  it("goes back to the overview, and from there to a page of the main sidebar", async () => {
    openTemplate(routes, "/settings/profile", primitives);
    await userEvent.click(screen.getByRole("link", { name: "Back to Lumen" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
    await userEvent.click(screen.getByRole("link", { name: "View all" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Customers" })).toBeVisible();
    expect(screen.getByText("Add this page’s content here.")).toBeVisible();
  });

  it("says so when an address has no page, with a way out", () => {
    openTemplate(routes, "/settings/nothing", primitives);
    expect(
      screen.getByRole("heading", { level: 1, name: "We can’t find that page" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Go to the overview" })).toHaveAttribute("href", "/");
  });

  it.each(["/", "/settings/profile", "/reports"])(
    "has no accessibility violations at %s",
    async (address) => {
      const { container } = openTemplate(routes, address, primitives);
      expect((await axe(container)).violations).toEqual([]);
    },
  );
});
