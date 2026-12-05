import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, NavigationMenu, type NavigationMenuItem, NavigationMenuLink } from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const products = [
  ["Components", "98 building blocks"],
  ["Blocks", "Ready-made sections"],
  ["Templates", "Full apps to start from"],
  ["Studio", "Design your theme"],
] as const;

const items: NavigationMenuItem[] = [
  {
    label: "Products",
    content: (
      <>
        {products.map(([title, description]) => (
          <NavigationMenuLink
            key={title}
            href={`/${title.toLowerCase()}`}
            title={title}
            description={description}
          />
        ))}
      </>
    ),
  },
  {
    label: "Resources",
    content: <NavigationMenuLink href="/guides" title="Guides" />,
  },
  { label: "Docs", href: "/docs" },
  { label: "Pricing", href: "/pricing" },
];

describe.each(eachPrimitive(implementations))("US-CMP-17 NavigationMenu (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  const productLinks = () =>
    screen
      .getAllByRole("link")
      .filter((link) => products.some(([title]) => link.textContent?.startsWith(title)));

  it("is a named navigation landmark with triggers and links", () => {
    renderIn(<NavigationMenu items={items} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("button", { name: "Products" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(within(nav).getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
  });

  it("moves between the top-level triggers with Tab", async () => {
    const user = userEvent.setup();
    renderIn(<NavigationMenu items={items} />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Products" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Resources" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Docs" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveFocus();
  });

  for (const key of ["{Enter}", "{ArrowDown}"]) {
    it(`opens the "Products" panel with ${key}`, async () => {
      const user = userEvent.setup();
      renderIn(<NavigationMenu items={items} />);
      const trigger = screen.getByRole("button", { name: "Products" });
      trigger.focus();
      await user.keyboard(key);
      await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
      await waitFor(() => expect(productLinks()).toHaveLength(4));
      expect(productLinks().map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
        ["/components", "Components98 building blocks"],
        ["/blocks", "BlocksReady-made sections"],
        ["/templates", "TemplatesFull apps to start from"],
        ["/studio", "StudioDesign your theme"],
      ]);
    });
  }

  it("closes the panel on Esc and returns focus to its trigger", async () => {
    const user = userEvent.setup();
    renderIn(<NavigationMenu items={items} />);
    const trigger = screen.getByRole("button", { name: "Products" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(productLinks()).toHaveLength(4));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    expect(trigger).toHaveFocus();
  });

  it("closes the panel on Esc from a link inside it, focusing the trigger", async () => {
    const user = userEvent.setup();
    renderIn(<NavigationMenu items={items} />);
    const trigger = screen.getByRole("button", { name: "Products" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(productLinks()).toHaveLength(4));
    (productLinks()[0] as HTMLElement).focus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("opens a sheet with the same links from the menu button", async () => {
    const user = userEvent.setup();
    renderIn(<NavigationMenu items={items} />);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Navigation" });
    const links = within(sheet)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(links).toEqual([
      "/components",
      "/blocks",
      "/templates",
      "/studio",
      "/guides",
      "/docs",
      "/pricing",
    ]);
    expect(within(sheet).getByText("Products")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<NavigationMenu items={items} />);
    await act(async () => {});
    expect((await axe(container)).violations).toEqual([]);
    screen.getByRole("button", { name: "Products" }).focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(productLinks()).toHaveLength(4));
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
