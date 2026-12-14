import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";

import { implementations, Tabs, TabsList, TabsPanel, type TabsProps, TabsTab } from ".";

function Project(props: Partial<TabsProps> & { withAudit?: boolean }) {
  const { withAudit, ...rest } = props;
  return (
    <Tabs defaultValue="overview" {...rest}>
      <TabsList aria-label="Project">
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="activity">Activity</TabsTab>
        {withAudit ? (
          <TabsTab value="audit" disabled>
            Audit
          </TabsTab>
        ) : null}
        <TabsTab value="settings">Settings</TabsTab>
      </TabsList>
      <TabsPanel value="overview">Overview panel</TabsPanel>
      <TabsPanel value="activity">Activity panel</TabsPanel>
      <TabsPanel value="audit">Audit panel</TabsPanel>
      <TabsPanel value="settings">Settings panel</TabsPanel>
    </Tabs>
  );
}

const visiblePanel = () => screen.getByRole("tabpanel");

describe.each(eachPrimitive(implementations))("US-CMP-16 Tabs (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("is a named tab list with one selected tab and its panel", () => {
    renderIn(<Project />);
    expect(screen.getByRole("tablist", { name: "Project" })).toBeInTheDocument();
    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(visiblePanel()).toHaveTextContent("Overview panel");
    expect(visiblePanel()).toHaveAccessibleName("Overview");
  });

  it("moves focus with Right, Left, Home and End, and the panel follows", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Project onValueChange={onValueChange} />);
    screen.getByRole("tab", { name: "Overview" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Activity panel"));
    expect(onValueChange).toHaveBeenLastCalledWith("activity");
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Settings" })).toHaveFocus();
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Settings panel"));
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Overview panel"));
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Settings" })).toHaveFocus();
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Settings panel"));
  });

  it("with manual activation, changes the panel only on Enter or Space", async () => {
    const user = userEvent.setup();
    renderIn(<Project activationMode="manual" />);
    screen.getByRole("tab", { name: "Overview" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
    expect(visiblePanel()).toHaveTextContent("Overview panel");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Activity panel"));
    await user.keyboard("{ArrowRight}");
    expect(visiblePanel()).toHaveTextContent("Activity panel");
    await user.keyboard(" ");
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Settings panel"));
  });

  it('skips the disabled "Audit" tab with the arrows', async () => {
    const user = userEvent.setup();
    renderIn(<Project withAudit />);
    const audit = screen.getByRole("tab", { name: "Audit" });
    expect(audit.hasAttribute("disabled") || audit.getAttribute("aria-disabled") === "true").toBe(
      true,
    );
    screen.getByRole("tab", { name: "Activity" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Settings" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
  });

  it("is controlled with value and onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderIn(<Project value="activity" onValueChange={onValueChange} />);
    expect(visiblePanel()).toHaveTextContent("Activity panel");
    await user.click(screen.getByRole("tab", { name: "Settings" }));
    expect(onValueChange).toHaveBeenCalledWith("settings");
    expect(visiblePanel()).toHaveTextContent("Activity panel");
  });

  it("moves with Up and Down when vertical", async () => {
    const user = userEvent.setup();
    renderIn(<Project orientation="vertical" />);
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
    screen.getByRole("tab", { name: "Overview" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
    await waitFor(() => expect(visiblePanel()).toHaveTextContent("Activity panel"));
  });

  it("shows counts after the label", () => {
    renderIn(
      <Tabs defaultValue="open">
        <TabsList aria-label="Issues">
          <TabsTab value="open" count={12}>
            Open
          </TabsTab>
          <TabsTab value="drafts" count={3}>
            Drafts
          </TabsTab>
        </TabsList>
        <TabsPanel value="open">Open issues</TabsPanel>
        <TabsPanel value="drafts">Drafts</TabsPanel>
      </Tabs>,
    );
    expect(screen.getByRole("tab", { name: "Open 12" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Drafts 3" })).toBeInTheDocument();
  });

  it("uses each variant's and size's look", () => {
    const { rerender } = renderIn(<Project variant="pill" size="sm" />);
    expect(screen.getByRole("tablist").className).toContain("bg-[var(--tabs-bg,var(--muted))]");
    expect(screen.getByRole("tab", { name: "Overview" }).className).toMatch(
      /aria-selected:bg-\[var\(--tabs-selected-bg,var\(--surface\)\)\]/,
    );
    rerender(
      <PrimitivesProvider value={primitive}>
        <Project />
      </PrimitivesProvider>,
    );
    expect(screen.getByRole("tablist").className).toMatch(/\bborder-b\b/);
    expect(screen.getByRole("tab", { name: "Overview" }).className).toMatch(/\bh-control\b/);
  });

  it("fades the cut edge when the list is wider than its space, and scrolls sideways", async () => {
    renderIn(<Project />);
    const scroller = screen.getByRole("tablist").parentElement as HTMLElement;
    expect(scroller.className).toMatch(/\boverflow-x-auto\b/);
    expect(scroller).not.toHaveAttribute("data-fade-end");
    Object.defineProperty(scroller, "scrollWidth", { configurable: true, value: 600 });
    Object.defineProperty(scroller, "clientWidth", { configurable: true, value: 300 });
    fireEvent.scroll(scroller);
    await waitFor(() => expect(scroller).toHaveAttribute("data-fade-end"));
    expect(scroller).not.toHaveAttribute("data-fade-start");
    scroller.scrollLeft = 300;
    fireEvent.scroll(scroller);
    await waitFor(() => expect(scroller).toHaveAttribute("data-fade-start"));
    expect(scroller).not.toHaveAttribute("data-fade-end");
    expect(scroller.className).toMatch(/data-fade-start:mask-l-from/);
    expect(scroller.className).toMatch(/data-fade-end:mask-r-from/);
  });

  it("leaves a panel out of the tab order when its content takes focus itself", async () => {
    renderIn(
      <Tabs defaultValue="code">
        <TabsList aria-label="Files">
          <TabsTab value="code">Code</TabsTab>
        </TabsList>
        <TabsPanel value="code" focusable={false}>
          <button type="button">Copy</button>
        </TabsPanel>
      </Tabs>,
    );
    await userEvent.tab();
    expect(screen.getByRole("tab", { name: "Code" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <>
        <Project withAudit />
        <Project variant="pill" orientation="vertical" />
      </>,
    );
    await act(async () => {});
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("Tabs as links", () => {
  const pages = [
    { href: "/icons", label: "Icons" },
    { href: "/illustrations", label: "Illustrations" },
  ];

  it.each(["base-ui", "radix"] as const)(
    "render each tab as a link to its page, the current one selected (%s)",
    async (primitives) => {
      const { container } = render(
        <PrimitivesProvider value={primitives}>
          <Tabs value="/icons" activationMode="manual">
            <TabsList aria-label="Graphics pages">
              {pages.map((page) =>
                primitives === "radix" ? (
                  <TabsTab key={page.href} value={page.href} asChild>
                    <a href={page.href}>{page.label}</a>
                  </TabsTab>
                ) : (
                  <TabsTab key={page.href} value={page.href} render={<a href={page.href} />}>
                    {page.label}
                  </TabsTab>
                ),
              )}
            </TabsList>
          </Tabs>
        </PrimitivesProvider>,
      );
      await act(async () => {});
      const icons = screen.getByRole("tab", { name: "Icons" });
      expect(icons.tagName).toBe("A");
      expect(icons).toHaveAttribute("href", "/icons");
      expect(icons).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("tab", { name: "Illustrations" })).toHaveAttribute(
        "aria-selected",
        "false",
      );
      expect((await axe(container)).violations).toEqual([]);
    },
  );
});
