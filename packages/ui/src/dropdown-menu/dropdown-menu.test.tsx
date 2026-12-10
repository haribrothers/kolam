import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import { PrimitivesProvider } from "../primitives";
import {
  ariaShortcut,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  type DropdownMenuProps,
  DropdownMenuSeparator,
  DropdownMenuSub,
  implementations,
  shortcutKeys,
} from ".";

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => vi.restoreAllMocks());

/** The keys a shortcut shows, as Kbd draws them (screen readers get aria-keyshortcuts). */
const shownKeys = (element: HTMLElement) =>
  [...element.querySelectorAll("[data-slot=kbd-key]")].map(
    (key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent,
  );

function ProjectMenu({
  onAction,
  ...props
}: Partial<DropdownMenuProps> & { onAction?: (name: string) => void }) {
  const run = (name: string) => ({
    onClick: () => onAction?.(name),
    onSelect: () => onAction?.(name),
  });
  return (
    <DropdownMenu trigger={<Button variant="outline">Project actions</Button>} {...props}>
      <DropdownMenuGroup label="Project">
        <DropdownMenuItem shortcut="F2" {...run("Rename")}>
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem shortcut="Mod+D" {...run("Duplicate")}>
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSub label="Move to">
          <DropdownMenuItem>Inbox</DropdownMenuItem>
          <DropdownMenuItem>Archive</DropdownMenuItem>
          <DropdownMenuItem>Drafts</DropdownMenuItem>
        </DropdownMenuSub>
        <DropdownMenuItem disabled>Archive</DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem shortcut="Backspace" variant="destructive" {...run("Delete")}>
        Delete
      </DropdownMenuItem>
    </DropdownMenu>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-15 DropdownMenu (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  const openWithKeyboard = async (user: ReturnType<typeof userEvent.setup>, key = "{Enter}") => {
    screen.getByRole("button", { name: "Project actions" }).focus();
    await user.keyboard(key);
    await screen.findByRole("menu");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Rename" })).toHaveFocus());
  };

  for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
    it(`opens with ${key.trim() || "Space"} and focuses the first item`, async () => {
      const user = userEvent.setup();
      renderIn(<ProjectMenu />);
      const trigger = screen.getByRole("button", { name: "Project actions" });
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      await openWithKeyboard(user, key);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    });
  }

  it('opens "Move to" with Right and closes it with Left', async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await openWithKeyboard(user);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const moveTo = screen.getByRole("menuitem", { name: "Move to" });
    await waitFor(() => expect(moveTo).toHaveFocus());
    expect(moveTo).toHaveAttribute("aria-haspopup", "menu");
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(2));
    const submenu = screen.getAllByRole("menu")[1] as HTMLElement;
    expect(
      within(submenu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Inbox", "Archive", "Drafts"]);
    await waitFor(() =>
      expect(within(submenu).getByRole("menuitem", { name: "Inbox" })).toHaveFocus(),
    );
    await user.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.getAllByRole("menu")).toHaveLength(1));
    await waitFor(() => expect(moveTo).toHaveFocus());
  });

  it('jumps to "Duplicate" when "d" is typed', async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await openWithKeyboard(user);
    await user.keyboard("d");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus());
  });

  it("skips the disabled item with the arrows", async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await openWithKeyboard(user);
    const archive = screen.getByRole("menuitem", { name: "Archive" });
    expect(archive).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus());
  });

  it("runs the item's action and closes, returning focus to the trigger", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    renderIn(<ProjectMenu onAction={onAction} />);
    await openWithKeyboard(user);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onAction).toHaveBeenCalledWith("Duplicate");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(screen.getByRole("button", { name: "Project actions" })).toHaveFocus();
  });

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await openWithKeyboard(user);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(screen.getByRole("button", { name: "Project actions" })).toHaveFocus();
  });

  it("toggles a checkbox item and stays open", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    renderIn(
      <DropdownMenu trigger={<Button variant="outline">Columns</Button>}>
        <DropdownMenuGroup label="Columns">
          <DropdownMenuCheckboxItem defaultChecked>Name</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem defaultChecked>Owner</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem onCheckedChange={onCheckedChange}>
            Status
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem defaultChecked>Updated</DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </DropdownMenu>,
    );
    await user.click(screen.getByRole("button", { name: "Columns" }));
    const status = await screen.findByRole("menuitemcheckbox", { name: "Status" });
    expect(status).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("menuitemcheckbox", { name: "Name" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await user.click(status);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(status).toHaveAttribute("aria-checked", "true"));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    // From the keyboard too: Enter toggles it back and the menu stays.
    status.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(status).toHaveAttribute("aria-checked", "false"));
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("puts the destructive item last, after a separator, in the danger colour", async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await user.click(screen.getByRole("button", { name: "Project actions" }));
    const menu = await screen.findByRole("menu");
    const items = within(menu).getAllByRole("menuitem");
    const last = items.at(-1) as HTMLElement;
    expect(last).toHaveAccessibleName("Delete");
    expect(last.className).toMatch(/\btext-danger-text\b/);
    const separator = within(menu).getByRole("separator");
    expect(separator.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(separator.nextElementSibling).toBe(last);
  });

  it("shows shortcuts as keys and announces them with aria-keyshortcuts", async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await user.click(screen.getByRole("button", { name: "Project actions" }));
    const duplicate = await screen.findByRole("menuitem", { name: "Duplicate" });
    const keys = shownKeys(duplicate);
    // jsdom is not an Apple platform.
    expect(keys).toEqual(["Ctrl", "D"]);
    expect(duplicate).toHaveAttribute("aria-keyshortcuts", "Control+D");
    expect(screen.getByRole("menuitem", { name: "Rename" })).toHaveAttribute(
      "aria-keyshortcuts",
      "F2",
    );
  });

  it("labels the group with its heading", async () => {
    const user = userEvent.setup();
    renderIn(<ProjectMenu />);
    await user.click(screen.getByRole("button", { name: "Project actions" }));
    expect(await screen.findByRole("group", { name: "Project" })).toBeInTheDocument();
  });

  it("renders items with href as links", async () => {
    const user = userEvent.setup();
    renderIn(
      <DropdownMenu trigger={<Button>Share</Button>}>
        <DropdownMenuItem href="/copy">Copy link</DropdownMenuItem>
      </DropdownMenu>,
    );
    await user.click(screen.getByRole("button", { name: "Share" }));
    const item = await screen.findByRole("menuitem", { name: "Copy link" });
    expect(item.tagName).toBe("A");
    expect(item).toHaveAttribute("href", "/copy");
  });

  it("is controlled with open and onOpenChange", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderIn(<ProjectMenu open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("with modal off, leaves the rest of the page usable while it is open", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderIn(
      <>
        <ProjectMenu open modal={false} onOpenChange={() => {}} />
        <button type="button" onClick={onClick}>
          Elsewhere
        </button>
      </>,
    );
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(document.body.style.pointerEvents).not.toBe("none");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<ProjectMenu />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Project actions" }));
    await screen.findByRole("menu");
    await act(async () => {});
    // The open popup is portalled to the body; landmarks belong to the page, not the component.
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});

describe("US-CMP-15 shortcut keys", () => {
  it("splits a shortcut at + into one key cap per key", () => {
    expect(shortcutKeys("Mod+Shift+z")).toEqual(["Mod", "Shift", "z"]);
    expect(shortcutKeys("F2")).toEqual(["F2"]);
  });

  for (const [platform, keys] of [
    ["MacIntel", ["⌘", "⇧", "Z", "⌫"]],
    ["Win32", ["Ctrl", "Shift", "Z", "⌫"]],
  ] as const) {
    it(`shows ${keys.join(" ")} on ${platform}`, () => {
      vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
      const { container } = render(
        <DropdownMenu trigger={<Button>Edit</Button>} defaultOpen container={document.body}>
          <DropdownMenuItem shortcut="Mod+Shift+Z">Redo</DropdownMenuItem>
          <DropdownMenuItem shortcut="Backspace">Delete</DropdownMenuItem>
        </DropdownMenu>,
      );
      expect(shownKeys(container.ownerDocument.body)).toEqual(keys);
    });
  }

  it("names the keys for aria-keyshortcuts", () => {
    expect(ariaShortcut("Mod+D", true)).toBe("Meta+D");
    expect(ariaShortcut("Mod+Shift+Z", false)).toBe("Control+Shift+Z");
  });
});
