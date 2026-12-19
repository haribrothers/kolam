import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  type SidebarProps,
  SidebarProvider,
  SidebarSubItem,
  SidebarTrigger,
  sidebarStateFromCookie,
} from ".";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const clearCookies = () => {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    // biome-ignore lint/suspicious/noDocumentCookie: tests reset the stored state.
    if (name) document.cookie = `${name}=; max-age=0; path=/`;
  }
};

/** Makes the screen a phone (under 640 px) for the media query the sidebar watches. */
function phoneScreen(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  clearCookies();
  vi.unstubAllGlobals();
});

function App(props: Partial<SidebarProps> & { path?: string }) {
  const { path = "/inbox", ...sidebar } = props;
  return (
    <SidebarProvider>
      <Sidebar currentPath={path} {...sidebar}>
        <SidebarContent>
          <SidebarGroup label="Workspace">
            <SidebarItem
              href="/"
              icon={<svg aria-hidden="true" />}
              // A router handles the click itself, as client-side links do.
              onClick={(event) => event.preventDefault()}
            >
              Home
            </SidebarItem>
            <SidebarItem href="/inbox" icon={<svg aria-hidden="true" />} badge={4}>
              Inbox
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Reports" collapsible>
            <SidebarItem
              href="/reports"
              icon={<svg aria-hidden="true" />}
              subItems={<SidebarSubItem href="/reports/revenue">Revenue</SidebarSubItem>}
            >
              Dashboards
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Settings">
            <SidebarItem href="/settings" icon={<svg aria-hidden="true" />}>
              Settings
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
        <input aria-label="Title" />
      </SidebarInset>
    </SidebarProvider>
  );
}

const sidebarRoot = () => document.querySelector("[data-slot=sidebar]") as HTMLElement;

describe.each(eachPrimitive({ "base-ui": Sidebar, radix: Sidebar }))(
  "US-CMP-18 Sidebar (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("renders expanded at 240 px with the group labels", () => {
      renderIn(<App />);
      expect(sidebarRoot()).toHaveAttribute("data-state", "expanded");
      const panel = screen.getByRole("navigation", { name: "Main" });
      expect(panel.className).toMatch(/\bw-sidebar-width\b/);
      for (const label of ["Workspace", "Reports", "Settings"]) {
        expect(screen.getByRole("group", { name: label })).toBeInTheDocument();
      }
      expect(screen.getByRole("link", { name: "Inbox 4" })).toBeInTheDocument();
    });

    it("marks its panel as chrome, so a see-through look turns it solid as the page scrolls", () => {
      renderIn(<App />);
      expect(screen.getByRole("navigation", { name: "Main" })).toHaveAttribute("data-chrome", "");
    });

    it("collapses to 56 px icons with Cmd + B and expands back with Ctrl + B", async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      await user.keyboard("{Meta>}b{/Meta}");
      expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
      expect(sidebarRoot()).toHaveAttribute("data-collapsible", "icon");
      expect(screen.getByRole("navigation").className).toMatch(
        /group-data-\[collapsible=icon\]\/sidebar:w-sidebar-collapsed/,
      );
      expect(screen.getByRole("button", { name: "Toggle sidebar" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarRoot()).toHaveAttribute("data-state", "expanded");
    });

    it("toggles from anywhere with focus, but not while typing in a text field", async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      screen.getByRole("link", { name: "Home" }).focus();
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
      expect(screen.getByRole("link", { name: "Home" })).toHaveFocus();
      await user.click(screen.getByRole("textbox", { name: "Title" }));
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
    });

    it("toggles with the trigger", async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      await user.click(trigger);
      expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
    });

    it('shows the item\'s name ("Inbox") in a tooltip on focus when collapsed', async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      await user.keyboard("{Control>}b{/Control}");
      await user.tab();
      await user.tab();
      const inbox = screen.getByRole("link", { name: "Inbox 4" });
      expect(inbox).toHaveFocus();
      const tooltip = await waitFor(() => {
        const found = document.querySelector("[data-slot=tooltip]");
        expect(found).not.toBeNull();
        return found as HTMLElement;
      });
      expect(tooltip).toHaveTextContent("Inbox");
    });

    it("shows no tooltip while expanded", async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      await user.tab();
      await user.tab();
      expect(screen.getByRole("link", { name: "Inbox 4" })).toHaveFocus();
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(document.querySelector("[data-slot=tooltip]")).toBeNull();
    });

    it('marks the item that matches the current path with aria-current="page" and nav-active', () => {
      renderIn(<App path="/inbox" />);
      const inbox = screen.getByRole("link", { name: "Inbox 4" });
      expect(inbox).toHaveAttribute("aria-current", "page");
      expect(inbox.className).toMatch(/aria-\[current=page\]:bg-nav-active/);
      expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    });

    it("marks a matching sub-item as the current page", () => {
      renderIn(<App path="/reports/revenue" />);
      expect(screen.getByRole("link", { name: "Revenue" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("link", { name: "Dashboards" })).not.toHaveAttribute("aria-current");
    });

    it("collapses and expands a group with Enter on its trigger", async () => {
      const user = userEvent.setup();
      renderIn(<App />);
      const trigger = screen.getByRole("button", { name: "Reports" });
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      trigger.focus();
      await user.keyboard("{Enter}");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      // A closed panel is gone (Base UI) or hidden in a closed panel that stays mounted (Radix).
      await waitFor(() => {
        const link = screen.queryByRole("link", { name: "Dashboards" });
        expect(link === null || link.closest("[data-state=closed]") !== null).toBe(true);
      });
      await user.keyboard("{Enter}");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(await screen.findByRole("link", { name: "Dashboards" })).toBeVisible();
    });

    it("stays collapsed after a reload: the cookie keeps the state", async () => {
      const user = userEvent.setup();
      const { unmount } = renderIn(<App />);
      await user.keyboard("{Control>}b{/Control}");
      expect(document.cookie).toContain("kolam-sidebar-state=collapsed");
      unmount();
      renderIn(<App />);
      expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
    });

    it("keeps the state under the storageKey cookie", async () => {
      const user = userEvent.setup();
      renderIn(
        <Sidebar storageKey="kolam-sidebar-docs">
          <SidebarContent>
            <SidebarGroup label="Docs">
              <SidebarItem href="/docs">Introduction</SidebarItem>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>,
      );
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarStateFromCookie(document.cookie, "kolam-sidebar-docs")).toBe(false);
      expect(sidebarStateFromCookie(document.cookie)).toBeUndefined();
    });

    it("still collapses where the browser refuses cookies, as in a sandboxed frame", async () => {
      const refuse = () => {
        throw new DOMException("The document is sandboxed.", "SecurityError");
      };
      const cookies = vi.spyOn(document, "cookie", "get").mockImplementation(refuse);
      const write = vi.spyOn(document, "cookie", "set").mockImplementation(refuse);
      try {
        const user = userEvent.setup();
        renderIn(<App />);
        expect(sidebarRoot()).toHaveAttribute("data-state", "expanded");
        await user.keyboard("{Control>}b{/Control}");
        expect(sidebarRoot()).toHaveAttribute("data-state", "collapsed");
        expect(write).toHaveBeenCalled();
      } finally {
        cookies.mockRestore();
        write.mockRestore();
      }
    });

    it('never collapses with collapsible="none"', async () => {
      const user = userEvent.setup();
      renderIn(<App collapsible="none" />);
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarRoot()).toHaveAttribute("data-state", "expanded");
    });

    it('hides completely when collapsed with collapsible="offcanvas"', async () => {
      const user = userEvent.setup();
      renderIn(<App collapsible="offcanvas" />);
      await user.keyboard("{Control>}b{/Control}");
      expect(sidebarRoot()).toHaveAttribute("data-collapsible", "offcanvas");
      expect(screen.getByRole("navigation").className).toMatch(
        /group-data-\[collapsible=offcanvas\]\/sidebar:invisible/,
      );
    });

    it("opens as a sheet from the left under 640 px, and closes after a link is followed", async () => {
      phoneScreen(true);
      const user = userEvent.setup();
      renderIn(<App />);
      expect(sidebarRoot().className).toMatch(/\bhidden\b.*\bsm:flex\b/);
      await user.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      const sheet = await screen.findByRole("dialog", { name: "Navigation" });
      expect(sheet).toHaveAttribute("data-side", "left");
      const nav = within(sheet).getByRole("navigation", { name: "Main" });
      expect(within(nav).getByRole("link", { name: "Inbox 4" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await user.click(within(nav).getByRole("link", { name: "Home" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("closes the sheet with Esc", async () => {
      phoneScreen(true);
      const user = userEvent.setup();
      renderIn(<App />);
      await user.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      await screen.findByRole("dialog", { name: "Navigation" });
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("has no axe violations, expanded, collapsed and as a sheet", async () => {
      const user = userEvent.setup();
      const { container, unmount } = renderIn(<App />);
      expect((await axe(container)).violations).toEqual([]);
      await user.keyboard("{Control>}b{/Control}");
      expect((await axe(container)).violations).toEqual([]);
      unmount();
      clearCookies();
      phoneScreen(true);
      renderIn(<App />);
      await user.click(screen.getByRole("button", { name: "Toggle sidebar" }));
      await screen.findByRole("dialog");
      await act(async () => {});
      const open = await axe(document.body, { rules: { region: { enabled: false } } });
      expect(open.violations).toEqual([]);
    });
  },
);

describe("sidebarStateFromCookie", () => {
  it("reads expanded, collapsed or nothing", () => {
    expect(sidebarStateFromCookie("a=1; kolam-sidebar-state=collapsed")).toBe(false);
    expect(sidebarStateFromCookie("kolam-sidebar-state=expanded")).toBe(true);
    expect(sidebarStateFromCookie("other=collapsed")).toBeUndefined();
    expect(sidebarStateFromCookie(undefined)).toBeUndefined();
  });
});
