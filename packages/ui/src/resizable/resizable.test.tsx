import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Resizable, ResizableHandle, ResizablePanel } from ".";

// jsdom has no layout: every group is 600 px wide and 400 px tall, so 10 px is 1⅔ % of the width.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () =>
      ({
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        width: 600,
        height: 400,
        right: 600,
        bottom: 400,
      }) as DOMRect,
  );
  window.localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

function DocsSplit({ autoSaveId }: { autoSaveId?: string }) {
  return (
    <Resizable direction="horizontal" autoSaveId={autoSaveId}>
      <ResizablePanel defaultSize={30} minSize={20} maxSize={50} collapsible>
        Sidebar
      </ResizablePanel>
      <ResizableHandle aria-label="Resize sidebar" />
      <ResizablePanel>Content</ResizablePanel>
    </Resizable>
  );
}

const handle = () => screen.getByRole("separator", { name: "Resize sidebar" });
const sidebar = () => screen.getByText("Sidebar");
const size = () => Number(sidebar().getAttribute("data-size"));

describe("US-CMP-29 Resizable", () => {
  it("is a focusable window splitter that reports the panel before it", () => {
    render(<DocsSplit />);
    expect(handle()).toHaveAttribute("tabindex", "0");
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    expect(handle()).toHaveAttribute("aria-valuenow", "30");
    expect(handle()).toHaveAttribute("aria-valuemax", "50");
    expect(handle()).toHaveAttribute("aria-controls", sidebar().id);
    expect(sidebar().style.flex).toMatch(/^30 1 0(px)?$/);
  });

  it("resizes the panel by 10 px with Left and Right", async () => {
    const user = userEvent.setup();
    render(<DocsSplit />);
    handle().focus();
    await user.keyboard("{ArrowRight}");
    expect(size()).toBeCloseTo(30 + 10 / 6, 1);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(size()).toBeCloseTo(30 - 10 / 6, 1);
  });

  it("keeps the panel within its min and max", async () => {
    const user = userEvent.setup();
    render(<DocsSplit />);
    handle().focus();
    await user.keyboard("{End}{ArrowRight}{ArrowRight}");
    expect(size()).toBeCloseTo(50, 5);
    expect(handle()).toHaveAttribute("aria-valuenow", "50");
    await user.keyboard("{Home}{ArrowLeft}");
    expect(size()).toBeCloseTo(20, 5);
    for (let i = 0; i < 20; i++) await user.keyboard("{ArrowLeft}");
    expect(size()).toBeCloseTo(20, 5);
  });

  it("collapses a collapsible panel with Enter, and restores it with Enter again", async () => {
    const user = userEvent.setup();
    render(<DocsSplit />);
    handle().focus();
    await user.keyboard("{ArrowRight}");
    const before = size();
    await user.keyboard("{Enter}");
    expect(size()).toBe(0);
    expect(sidebar()).toHaveAttribute("data-collapsed");
    await user.keyboard("{Enter}");
    expect(size()).toBeCloseTo(before, 5);
    expect(sidebar()).not.toHaveAttribute("data-collapsed");
  });

  it("collapses and restores a collapsible panel with a double click", async () => {
    const user = userEvent.setup();
    render(<DocsSplit />);
    await user.dblClick(handle());
    expect(size()).toBe(0);
    await user.dblClick(handle());
    expect(size()).toBeCloseTo(30, 5);
  });

  it("puts panels that can't collapse back to their default sizes with a double click", async () => {
    const user = userEvent.setup();
    render(
      <Resizable direction="vertical">
        <ResizablePanel defaultSize={60}>Editor</ResizablePanel>
        <ResizableHandle aria-label="Resize terminal" />
        <ResizablePanel>Terminal</ResizablePanel>
      </Resizable>,
    );
    const terminal = screen.getByRole("separator", { name: "Resize terminal" });
    terminal.focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(terminal).not.toHaveAttribute("aria-valuenow", "60");
    await user.dblClick(terminal);
    expect(terminal).toHaveAttribute("aria-valuenow", "60");
  });

  it("resizes stacked panels with Up and Down", async () => {
    const user = userEvent.setup();
    render(
      <Resizable direction="vertical">
        <ResizablePanel defaultSize={50}>Editor</ResizablePanel>
        <ResizableHandle />
        <ResizablePanel>Terminal</ResizablePanel>
      </Resizable>,
    );
    const separator = screen.getByRole("separator", { name: "Resize" });
    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    separator.focus();
    await user.keyboard("{ArrowDown}");
    expect(Number(screen.getByText("Editor").getAttribute("data-size"))).toBeCloseTo(52.5, 1);
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(Number(screen.getByText("Editor").getAttribute("data-size"))).toBeCloseTo(47.5, 1);
  });

  it("saves sizes under kolam-resizable-<autoSaveId> and restores them on the next visit", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DocsSplit autoSaveId="docs-split" />);
    handle().focus();
    await user.keyboard("{End}");
    expect(JSON.parse(window.localStorage.getItem("kolam-resizable-docs-split") ?? "[]")).toEqual([
      50, 50,
    ]);
    unmount();
    render(<DocsSplit autoSaveId="docs-split" />);
    expect(size()).toBe(50);
  });

  it("ignores saved sizes that don't fit the panels", () => {
    window.localStorage.setItem("kolam-resizable-docs-split", JSON.stringify([10, 20, 70]));
    render(<DocsSplit autoSaveId="docs-split" />);
    expect(size()).toBe(30);
  });

  it("has no axe violations", async () => {
    const { container } = render(<DocsSplit />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
