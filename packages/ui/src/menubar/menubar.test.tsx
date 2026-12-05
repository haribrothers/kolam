import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, Menubar } from ".";
import { editorMenus } from "./menubar.demo";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => vi.restoreAllMocks());

const noAction = () => ({ onClick: () => {}, onSelect: () => {} });

const shortcutOf = (name: string) =>
  [...screen.getByRole("menuitem", { name }).querySelectorAll("[data-slot=kbd-key]")]
    .map((key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent)
    .join(" ");

describe.each(eachPrimitive(implementations))("US-CMP-17 Menubar (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  const openEdit = async (user: ReturnType<typeof userEvent.setup>) => {
    const edit = screen.getByRole("menuitem", { name: "Edit" });
    edit.focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(edit).toHaveAttribute("aria-expanded", "true"));
    return edit;
  };

  it('shows "File · Edit · View · Help" in a menubar', () => {
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    const bar = screen.getByRole("menubar", { name: "Editor" });
    expect(
      within(bar)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["File", "Edit", "View", "Help"]);
  });

  it("opens a menu with Down and focuses its first item", async () => {
    const user = userEvent.setup();
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    await openEdit(user);
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Undo" })).toHaveFocus());
  });

  it('opens "View" and closes "Edit" with Right', async () => {
    const user = userEvent.setup();
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    const edit = await openEdit(user);
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Undo" })).toHaveFocus());
    await user.keyboard("{ArrowRight}");
    const view = screen.getByRole("menuitem", { name: "View" });
    await waitFor(() => expect(view).toHaveAttribute("aria-expanded", "true"));
    await waitFor(() => expect(edit).toHaveAttribute("aria-expanded", "false"));
    expect(screen.queryByRole("menuitem", { name: "Undo" })).toBeNull();
    const ruler = await screen.findByRole("menuitemcheckbox", { name: "Show ruler" });
    expect(ruler).toBeVisible();
  });

  it("closes on Esc", async () => {
    const user = userEvent.setup();
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    const edit = await openEdit(user);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(edit).toHaveAttribute("aria-expanded", "false"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it('shows "Ctrl Z" for Undo on Windows', async () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("Win32");
    const user = userEvent.setup();
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    await openEdit(user);
    expect(shortcutOf("Undo")).toBe("Ctrl Z");
    expect(screen.getByRole("menuitem", { name: "Undo" })).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+Z",
    );
  });

  it('shows "⌘ Z" for Undo on macOS', async () => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const user = userEvent.setup();
    renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    await openEdit(user);
    expect(shortcutOf("Undo")).toBe("⌘ Z");
    expect(shortcutOf("Redo")).toBe("⇧ ⌘ Z");
    expect(screen.getByRole("menuitem", { name: "Undo" })).toHaveAttribute(
      "aria-keyshortcuts",
      "Meta+Z",
    );
  });

  it("runs an item's action", async () => {
    const user = userEvent.setup();
    const ran = vi.fn();
    renderIn(
      <Menubar
        aria-label="Editor"
        menus={editorMenus((name) => ({ onClick: () => ran(name), onSelect: () => ran(name) }))}
      />,
    );
    await openEdit(user);
    await user.click(screen.getByRole("menuitem", { name: "Copy" }));
    expect(ran).toHaveBeenCalledWith("Copy");
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Menubar aria-label="Editor" menus={editorMenus(noAction)} />);
    expect((await axe(container)).violations).toEqual([]);
    await openEdit(user);
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
