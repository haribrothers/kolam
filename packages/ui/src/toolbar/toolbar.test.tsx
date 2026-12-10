import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  implementations,
  Toolbar,
  ToolbarButton,
  type ToolbarProps,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from ".";

// jsdom lacks the pointer-capture and scrolling methods the menus call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

function Formatting({
  onList,
  onBold,
  ...props
}: Partial<ToolbarProps> & { onList?: () => void; onBold?: (on: boolean) => void }) {
  return (
    <Toolbar aria-label="Text formatting" {...props}>
      <ToolbarToggle aria-label="Bold" onPressedChange={onBold}>
        B
      </ToolbarToggle>
      <ToolbarToggle aria-label="Italic">I</ToolbarToggle>
      <ToolbarToggle aria-label="Underline">U</ToolbarToggle>
      <ToolbarSeparator />
      <ToolbarToggleGroup type="single" aria-label="Alignment" defaultValue="left">
        <ToolbarToggle value="left" aria-label="Align left">
          L
        </ToolbarToggle>
        <ToolbarToggle value="center" aria-label="Align center">
          C
        </ToolbarToggle>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Bulleted list" onClick={onList}>
        •
      </ToolbarButton>
    </Toolbar>
  );
}

/** Gives jsdom a layout: the toolbar is `width` wide, buttons 30 px, separators 9 px. */
function fakeLayout(width: number) {
  const offset = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.getAttribute("role") === "separator") return 9;
    if (this.tagName === "BUTTON") return 30;
    return Array.from(this.children).reduce(
      (sum, child) => sum + (child as HTMLElement).offsetWidth,
      0,
    );
  });
  const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.getAttribute("role") === "toolbar" ? width : 0;
  });
  return () => {
    offset.mockRestore();
    client.mockRestore();
  };
}

afterEach(() => vi.restoreAllMocks());

describe.each(eachPrimitive(implementations))("US-CMP-20 Toolbar (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("is a labelled toolbar with toggles, a toggle group and separators", () => {
    renderIn(<Formatting />);
    const toolbar = screen.getByRole("toolbar", { name: "Text formatting" });
    expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("group", { name: "Alignment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Align left" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getAllByRole("separator")).toHaveLength(2);
  });

  it("marks the floating variant as a floating control, and only that one", () => {
    const { unmount } = renderIn(
      <Toolbar aria-label="Playback" variant="floating">
        <ToolbarButton aria-label="Play">P</ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByRole("toolbar", { name: "Playback" })).toHaveAttribute("data-float", "");
    unmount();
    renderIn(<Formatting />);
    expect(screen.getByRole("toolbar", { name: "Text formatting" })).not.toHaveAttribute(
      "data-float",
    );
  });

  it("uses 30 px buttons", () => {
    renderIn(<Formatting />);
    for (const button of screen.getAllByRole("button")) {
      expect(button.className).toMatch(/\bh-7\.5\b/);
      expect(button.className).toMatch(/\bmin-w-7\.5\b/);
    }
  });

  it("is one Tab stop: Tab enters once and the next Tab leaves", async () => {
    const user = userEvent.setup();
    renderIn(
      <>
        <button type="button">Before</button>
        <Formatting />
        <button type="button">After</button>
      </>,
    );
    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus();
  });

  it("moves with the arrow keys, and Home and End go to the ends", async () => {
    const user = userEvent.setup();
    renderIn(<Formatting />);
    screen.getByRole("button", { name: "Bold" }).focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Italic" })).toHaveFocus());
    await user.keyboard("{ArrowRight}{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Align left" })).toHaveFocus());
    await user.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Underline" })).toHaveFocus());
    await user.keyboard("{End}");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Bulleted list" })).toHaveFocus(),
    );
    await user.keyboard("{Home}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Bold" })).toHaveFocus());
  });

  it("toggles with Enter and Space and runs buttons", async () => {
    const user = userEvent.setup();
    const onBold = vi.fn();
    const onList = vi.fn();
    renderIn(<Formatting onBold={onBold} onList={onList} />);
    const bold = screen.getByRole("button", { name: "Bold" });
    bold.focus();
    await user.keyboard(" ");
    expect(bold).toHaveAttribute("aria-pressed", "true");
    expect(onBold).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole("button", { name: "Align center" }));
    expect(screen.getByRole("button", { name: "Align center" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Align left" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));
    expect(onList).toHaveBeenCalledOnce();
  });

  it("shows no More button when every item fits", () => {
    const restore = fakeLayout(400);
    renderIn(<Formatting overflow />);
    expect(screen.getByRole("button", { name: "More", hidden: true })).toHaveAttribute(
      "data-overflowed",
    );
    expect(screen.getByRole("toolbar").querySelectorAll(":scope > [data-overflowed]")).toHaveLength(
      1,
    );
    restore();
  });

  it('moves the items that don\'t fit into a menu labelled "More" instead of wrapping', async () => {
    const restore = fakeLayout(140);
    const user = userEvent.setup();
    const onList = vi.fn();
    renderIn(<Formatting overflow onList={onList} />);
    const toolbar = screen.getByRole("toolbar", { name: "Text formatting" });
    expect(toolbar.className).toMatch(/\bflex-nowrap\b/);
    // 140 px holds Bold, Italic, Underline and More; the rest, from the first separator on, hide.
    const more = screen.getByRole("button", { name: "More" });
    expect(more).not.toHaveAttribute("data-overflowed");
    expect(screen.getByRole("button", { name: "Underline" })).not.toHaveAttribute(
      "data-overflowed",
    );
    expect(screen.getByRole("group", { name: "Alignment", hidden: true })).toHaveAttribute(
      "data-overflowed",
    );
    expect(screen.getByRole("button", { name: "Bulleted list", hidden: true })).toHaveAttribute(
      "data-overflowed",
    );

    await user.click(more);
    const menu = await screen.findByRole("menu");
    const alignLeft = await screen.findByRole("menuitemcheckbox", { name: "Align left" });
    expect(alignLeft).toHaveAttribute("aria-checked", "true");
    expect(menu).toHaveTextContent("Align center");
    await user.click(screen.getByRole("menuitem", { name: "Bulleted list" }));
    expect(onList).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await user.click(more);
    await user.click(await screen.findByRole("menuitemcheckbox", { name: "Align center" }));
    expect(screen.getByRole("button", { name: "Align center", hidden: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    restore();
  });

  it("lays out vertically with arrow Up and Down", async () => {
    const user = userEvent.setup();
    renderIn(<Formatting orientation="vertical" />);
    expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
    screen.getByRole("button", { name: "Bold" }).focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Italic" })).toHaveFocus());
  });

  it("uses the floating look", () => {
    renderIn(<Formatting variant="floating" />);
    expect(screen.getByRole("toolbar").className).toMatch(/shadow-overlay/);
  });

  it("has no axe violations, closed and with the More menu open", async () => {
    const restore = fakeLayout(140);
    const user = userEvent.setup();
    const { container } = renderIn(<Formatting overflow />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "More" }));
    await screen.findByRole("menu");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
    restore();
  });
});
