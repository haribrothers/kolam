import { primitiveNames } from "@internal/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { compactCount, Sidebar02, type Sidebar02Props } from "../blocks/sidebar-02/sidebar-02";
import { PrimitivesProvider } from "../src/primitives";
import { expectUsesMatchImports } from "./blocks";

const clearCookies = () => {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    // biome-ignore lint/suspicious/noDocumentCookie: the test starts without the stored choice.
    if (name) document.cookie = `${name}=; max-age=0; path=/`;
  }
};
/** Makes the window a phone's, or not. */
const phone = (is: boolean) =>
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: is && media.includes("width < 40rem"),
    media,
    addEventListener() {},
    removeEventListener() {},
  }));

beforeEach(() => phone(false));
afterEach(() => {
  clearCookies();
  vi.unstubAllGlobals();
});

describe.each(primitiveNames)("US-BLK-30 Collapsible app sidebar (%s)", (name) => {
  const block = (props: Sidebar02Props = {}) => (
    <PrimitivesProvider value={name}>
      <Sidebar02 {...props} />
    </PrimitivesProvider>
  );
  const nav = () => screen.getByRole("navigation", { name: "Main" });
  const state = () =>
    document.querySelector("[data-slot=sidebar]")?.getAttribute("data-state") ?? "none";

  it("shows Lumen, the pages with their counts, the Workspace group and Collapse last", () => {
    render(block());
    const links = within(nav()).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Lumen",
      "Overview",
      "Reports",
      "Customers 1.2k",
      "Invoices 3",
      "Integrations",
      "Settings",
    ]);
    const group = within(nav()).getByRole("group", { name: "Workspace" });
    expect(
      within(group)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Integrations", "Settings"]);
    const collapse = within(nav()).getByRole("button", { name: "Collapse" });
    const last = links.at(-1) as HTMLElement;
    expect(last.compareDocumentPosition(collapse) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });

  it("writes counts over 999 in the compact format", () => {
    expect([0, 3, 999, 1000, 1240, 12_900, 1_250_000].map(compactCount)).toEqual([
      "0",
      "3",
      "999",
      "1k",
      "1.2k",
      "12.9k",
      "1.3m",
    ]);
  });

  it("collapses by its button and by Cmd or Ctrl + B, and the button's name follows", async () => {
    const user = userEvent.setup();
    render(block());
    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(state()).toBe("collapsed");
    const expand = screen.getByRole("button", { name: "Expand" });
    expect(expand).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Collapse" })).toBeNull();
    await user.keyboard("{Meta>}b{/Meta}");
    expect(state()).toBe("expanded");
    expect(screen.getByRole("button", { name: "Collapse" })).toBeInTheDocument();
    await user.keyboard("{Control>}b{/Control}");
    expect(state()).toBe("collapsed");
  });

  it("keeps the state in the cookie, under the name storageKey gives it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(block());
    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(document.cookie).toBe("kolam-sidebar-state=collapsed");
    unmount();
    render(block({ storageKey: "my-app-sidebar" }));
    expect(state()).toBe("expanded");
    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(document.cookie).toContain("my-app-sidebar=collapsed");
  });

  it("renders collapsed on the server when the cookie said so", () => {
    expect(renderToString(block({ defaultOpen: false }))).toMatch(
      /data-slot="sidebar" data-state="collapsed" data-collapsible="icon"/,
    );
    expect(renderToString(block())).toContain('data-slot="sidebar" data-state="expanded"');
  });

  it("marks the current page with aria-current and the nav-active fill", () => {
    render(block({ currentPath: "/invoices" }));
    const current = within(nav())
      .getAllByRole("link")
      .filter((link) => link.hasAttribute("aria-current"));
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Invoices");
    expect(current[0]).toHaveAttribute("aria-current", "page");
    expect(current[0]).toHaveClass("aria-[current=page]:bg-nav-active");
  });

  it("opens as a sheet from Open navigation on a phone, without Collapse", async () => {
    phone(true);
    const user = userEvent.setup();
    render(block());
    const open = screen.getByRole("button", { name: "Open navigation" });
    expect(open).toHaveAttribute("aria-expanded", "false");
    await user.click(open);
    const sheet = await screen.findByRole("dialog", { name: "Navigation" });
    expect(within(sheet).getByRole("link", { name: "Reports" })).toBeInTheDocument();
    expect(within(sheet).queryByRole("button", { name: "Collapse" })).toBeNull();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows only what it is given once it has groups of its own", () => {
    const { container } = render(
      block({
        groups: [{ items: [{ label: "Boards", href: "/boards", icon: "grid" }] }],
        brand: { name: "Acme", note: "Staging", href: "/home" },
        account: { name: "Ravi Shah", role: "Editor" },
        children: <p>The page</p>,
      }),
    );
    expect(container).not.toHaveTextContent(/Lumen|Overview|Ana|Workspace/);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(nav()).toHaveTextContent("Staging");
    // Without a bar over the page, the person is at the foot of the sidebar.
    expect(nav()).toHaveTextContent("Editor");
    expect(screen.getByText("The page")).toBeVisible();
  });

  it("has no accessibility violations, expanded or collapsed", async () => {
    const { container } = render(block());
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Collapse" }));
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-30 sidebar-02 as a registry block", () => {
  it("uses every component it imports and nothing else, so no Pro item", async () =>
    expectUsesMatchImports("sidebar-02", ["sidebar-02.tsx", "sample-data.ts"], []));
});
