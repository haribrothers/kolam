import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "../dropdown-menu";
import { PrimitivesProvider } from "../primitives";
import { ContextMenu, type ContextMenuProps, implementations } from ".";

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

function Canvas(props: Partial<ContextMenuProps>) {
  return (
    <ContextMenu
      role="group"
      aria-label="Canvas"
      items={
        <>
          <DropdownMenuItem shortcut="Mod+[">Back</DropdownMenuItem>
          <DropdownMenuItem shortcut="Mod+R">Reload</DropdownMenuItem>
          <DropdownMenuSub label="Share">
            <DropdownMenuItem>Copy link</DropdownMenuItem>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem defaultChecked>Show grid</DropdownMenuCheckboxItem>
          <DropdownMenuItem disabled>Inspect</DropdownMenuItem>
        </>
      }
      {...props}
    >
      <p>Right-click here</p>
      <button type="button">Logo.svg</button>
    </ContextMenu>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-15 ContextMenu (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("opens on right-click with the same items as a dropdown menu", async () => {
    const onOpenChange = vi.fn();
    renderIn(<Canvas onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.contextMenu(screen.getByText("Right-click here"), { clientX: 40, clientY: 30 });
    const menu = await screen.findByRole("menu");
    expect(menu).toBeVisible();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("menuitem", { name: "Back" })).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+[",
    );
    expect(screen.getByRole("menuitemcheckbox", { name: "Show grid" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "Inspect" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("opens after a 500 ms long-press, not before", async () => {
    renderIn(<Canvas />);
    const area = screen.getByText("Right-click here");
    // Base UI follows touch events and Radix follows touch pointer events; a finger sends both.
    fireEvent.pointerDown(area, { pointerType: "touch", clientX: 40, clientY: 30, button: 0 });
    fireEvent.touchStart(area, { touches: [{ clientX: 40, clientY: 30 }] });
    await wait(350);
    expect(screen.queryByRole("menu")).toBeNull();
    // Radix's own long-press waits 700 ms; the menu is open well before that.
    await wait(250);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.pointerUp(area, { pointerType: "touch" });
    fireEvent.touchEnd(area);
  });

  it("does not open when the finger lifts early", async () => {
    renderIn(<Canvas />);
    const area = screen.getByText("Right-click here");
    fireEvent.pointerDown(area, { pointerType: "touch", clientX: 40, clientY: 30, button: 0 });
    fireEvent.touchStart(area, { touches: [{ clientX: 40, clientY: 30 }] });
    await wait(200);
    fireEvent.pointerUp(area, { pointerType: "touch" });
    fireEvent.touchEnd(area);
    await wait(500);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  for (const [name, key] of [
    ["Shift + F10", "{Shift>}{F10}{/Shift}"],
    ["the Menu key", "{ContextMenu}"],
  ] as const) {
    it(`opens with ${name} on a focused item inside the area`, async () => {
      const user = userEvent.setup();
      renderIn(<Canvas />);
      screen.getByRole("button", { name: "Logo.svg" }).focus();
      await user.keyboard(key);
      expect(await screen.findByRole("menu")).toBeVisible();
    });
  }

  it("closes on Esc", async () => {
    const user = userEvent.setup();
    renderIn(<Canvas />);
    screen.getByRole("button", { name: "Logo.svg" }).focus();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("toggles a checkbox item and stays open", async () => {
    const user = userEvent.setup();
    renderIn(<Canvas />);
    fireEvent.contextMenu(screen.getByText("Right-click here"), { clientX: 40, clientY: 30 });
    const grid = await screen.findByRole("menuitemcheckbox", { name: "Show grid" });
    await user.click(grid);
    await waitFor(() => expect(grid).toHaveAttribute("aria-checked", "false"));
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("has no axe violations, closed and open", async () => {
    const { container } = renderIn(<Canvas />);
    expect((await axe(container)).violations).toEqual([]);
    fireEvent.contextMenu(screen.getByText("Right-click here"), { clientX: 40, clientY: 30 });
    await screen.findByRole("menu");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
