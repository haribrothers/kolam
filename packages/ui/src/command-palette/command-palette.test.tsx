import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { CommandGroup, CommandItem, CommandPalette, type CommandPaletteProps } from ".";
import { collectCommands, matchesQuery } from "./styles";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const pageNames = [
  "Theme editor",
  "Themes gallery",
  "Home",
  "Components",
  "Blocks",
  "Templates",
  "Docs",
  "Changelog",
  "Pricing",
  "Team members",
];

function Palette(props: Partial<CommandPaletteProps> & { onRun?: (name: string) => void }) {
  const { onRun = () => {}, ...palette } = props;
  return (
    <CommandPalette {...palette}>
      <CommandGroup heading="Pages">
        {pageNames.map((name) => (
          <CommandItem
            key={name}
            keywords={name === "Theme editor" ? ["colours"] : undefined}
            onSelect={() => onRun(name)}
          >
            {name}
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading="Actions">
        <CommandItem shortcut="⌘⇧L" onSelect={() => onRun("Toggle theme")}>
          Toggle theme
        </CommandItem>
        <CommandItem disabled onSelect={() => onRun("Invite people")}>
          Invite people
        </CommandItem>
      </CommandGroup>
    </CommandPalette>
  );
}

/** A page that opens the palette with its shortcut and remembers what ran. */
function Page({ onRun }: { onRun: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button">Elsewhere</button>
      <Palette open={open} onOpenChange={setOpen} onRun={onRun} />
    </>
  );
}

describe.each(eachPrimitive({ "base-ui": CommandPalette, radix: CommandPalette }))(
  "US-CMP-19 CommandPalette (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);
    const input = () => screen.getByRole("combobox", { name: "Search commands" });

    it("opens with Cmd + K, focus in the input, and Ctrl + K closes it again", async () => {
      const user = userEvent.setup();
      renderIn(<Page onRun={() => {}} />);
      expect(screen.queryByRole("dialog")).toBeNull();
      await user.keyboard("{Meta>}k{/Meta}");
      const dialog = await screen.findByRole("dialog", { name: "Command palette" });
      await waitFor(() => expect(within(dialog).getByRole("combobox")).toHaveFocus());
      await user.keyboard("{Control>}k{/Control}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("opens with Ctrl + K even from another control", async () => {
      const user = userEvent.setup();
      renderIn(<Page onRun={() => {}} />);
      screen.getByRole("button", { name: "Elsewhere" }).focus();
      await user.keyboard("{Control>}k{/Control}");
      await screen.findByRole("dialog");
      await waitFor(() => expect(input()).toHaveFocus());
    });

    it("runs the highlighted command's onSelect on Down then Enter, and closes", async () => {
      const user = userEvent.setup();
      const onRun = vi.fn();
      renderIn(<Page onRun={onRun} />);
      await user.keyboard("{Control>}k{/Control}");
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("{ArrowDown}");
      const first = screen.getByRole("option", { name: "Theme editor" });
      expect(first).toHaveAttribute("aria-selected", "true");
      expect(input()).toHaveAttribute("aria-activedescendant", first.id);
      await user.keyboard("{ArrowDown}{Enter}");
      expect(onRun).toHaveBeenCalledExactlyOnceWith("Themes gallery");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("runs a command on click and closes", async () => {
      const user = userEvent.setup();
      const onRun = vi.fn();
      renderIn(<Page onRun={onRun} />);
      await user.keyboard("{Control>}k{/Control}");
      await user.click(await screen.findByRole("option", { name: "Pricing" }));
      expect(onRun).toHaveBeenCalledWith("Pricing");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it('groups results for "the" under Pages and Actions and announces the count', async () => {
      const user = userEvent.setup();
      renderIn(<Palette defaultOpen />);
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("the");
      const pages = screen.getByRole("group", { name: "Pages" });
      const actions = screen.getByRole("group", { name: "Actions" });
      expect(
        within(pages)
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["Theme editor", "Themes gallery"]);
      expect(within(actions).getAllByRole("option", { name: "Toggle theme" })).toHaveLength(1);
      expect(within(actions).getAllByRole("option")).toHaveLength(1);
      expect(screen.getByRole("status")).toHaveTextContent("3 results");
      // Typing highlights the first match, so Enter runs it straight away.
      expect(screen.getByRole("option", { name: "Theme editor" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    it("matches command keywords, ignoring case", async () => {
      const user = userEvent.setup();
      renderIn(<Palette defaultOpen />);
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("COLOURS");
      expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Theme editor"]);
      expect(screen.getByRole("status")).toHaveTextContent("1 result");
    });

    it('shows No results for "zebra" and the hint when nothing matches', async () => {
      const user = userEvent.setup();
      renderIn(<Palette defaultOpen />);
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("zebra");
      expect(screen.queryAllByRole("option")).toHaveLength(0);
      expect(screen.getByText('No results for "zebra"')).toBeVisible();
      expect(screen.getByText("Try a page name or an action.")).toBeVisible();
      expect(screen.getByRole("status")).toHaveTextContent("No results");
    });

    it("lists every result, the rest past eight scroll in the list", async () => {
      renderIn(<Palette defaultOpen />);
      await screen.findByRole("dialog");
      const list = screen.getByRole("listbox", { name: "Commands" });
      expect(within(list).getAllByRole("option")).toHaveLength(12);
      expect(list.className).toMatch(/\boverflow-y-auto\b/);
    });

    it("skips disabled commands with the arrow keys", async () => {
      const user = userEvent.setup();
      const onRun = vi.fn();
      renderIn(<Palette defaultOpen onRun={onRun} />);
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("t");
      await user.keyboard("{ArrowUp}");
      // From the first match, Up stays put; the last enabled match is Toggle theme.
      for (let i = 0; i < 12; i++) await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("option", { name: "Toggle theme" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      expect(screen.getByRole("option", { name: "Invite people" })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
      await user.keyboard("{Enter}");
      expect(onRun).toHaveBeenCalledWith("Toggle theme");
    });

    it("shows the footer hints and a command's shortcut", async () => {
      renderIn(<Palette defaultOpen />);
      const dialog = await screen.findByRole("dialog");
      const footer = dialog.querySelector("[data-slot=command-palette-footer]") as HTMLElement;
      expect(footer).toHaveTextContent("↑↓ move");
      expect(footer).toHaveTextContent("↵ open");
      expect(footer).toHaveTextContent("esc close");
      const toggle = screen.getByRole("option", { name: "Toggle theme" });
      expect([...toggle.querySelectorAll("[data-slot=kbd-key]")].map((k) => k.textContent)).toEqual(
        ["⌘", "⇧", "L"],
      );
    });

    it("closes on Esc and starts empty the next time", async () => {
      const user = userEvent.setup();
      renderIn(<Page onRun={() => {}} />);
      await user.keyboard("{Control>}k{/Control}");
      await waitFor(() => expect(input()).toHaveFocus());
      await user.keyboard("zebra{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await user.keyboard("{Control>}k{/Control}");
      await waitFor(() => expect(input()).toHaveFocus());
      expect(input()).toHaveValue("");
    });

    it("renders in place with the inline variant", async () => {
      const user = userEvent.setup();
      const onRun = vi.fn();
      renderIn(<Palette variant="inline" defaultQuery="the" onRun={onRun} />);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getAllByRole("option")).toHaveLength(3);
      input().focus();
      await user.keyboard("{Enter}");
      expect(onRun).toHaveBeenCalledWith("Theme editor");
    });

    it("keeps the highlighted result in view without scrolling the page", async () => {
      const scrolled = vi.spyOn(Element.prototype, "scrollIntoView");
      const user = userEvent.setup();
      renderIn(<Palette variant="inline" />);
      input().focus();
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(scrolled).not.toHaveBeenCalled();
      scrolled.mockRestore();
    });

    it("has no axe violations, with results and with none", async () => {
      const user = userEvent.setup();
      const { container } = renderIn(<Palette variant="inline" defaultQuery="the" />);
      expect((await axe(container)).violations).toEqual([]);
      input().focus();
      await user.clear(input());
      await user.keyboard("zebra");
      expect((await axe(container)).violations).toEqual([]);
    });

    it("has no axe violations as an open dialog", async () => {
      renderIn(<Palette defaultOpen />);
      await screen.findByRole("dialog");
      await act(async () => {});
      const open = await axe(document.body, { rules: { region: { enabled: false } } });
      expect(open.violations).toEqual([]);
    });
  },
);

describe("US-CMP-19 command search", () => {
  it("reads groups and commands through fragments", () => {
    const sections = collectCommands(
      <>
        <CommandGroup heading="Pages">
          {/* biome-ignore lint/complexity/noUselessFragments: the search looks through fragments. */}
          <>
            <CommandItem>Home</CommandItem>
          </>
        </CommandGroup>
        <CommandItem value="Loose">
          <span>Loose one</span>
        </CommandItem>
      </>,
    );
    expect(sections.map((s) => [s.heading, s.commands.map((c) => c.text)])).toEqual([
      ["Pages", ["Home"]],
      [undefined, ["Loose"]],
    ]);
  });

  it("matches a case-insensitive part of the label or a keyword", () => {
    expect(matchesQuery({ text: "Toggle theme", keywords: ["dark"] }, "THE")).toBe(true);
    expect(matchesQuery({ text: "Toggle theme", keywords: ["dark"] }, "Dar")).toBe(true);
    expect(matchesQuery({ text: "Toggle theme" }, "zebra")).toBe(false);
  });
});
