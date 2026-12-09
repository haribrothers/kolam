import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
  implementations,
} from ".";

// jsdom lacks the pointer-capture and scrolling methods the popups call.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Pretends the screen is a phone (under 640 px) or a desktop. */
function stubScreen(phone: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: phone && query.includes("max-width: 639px"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

function Rename(props: Partial<DialogProps> & { children?: ReactNode }) {
  return (
    <Dialog {...props}>
      <DialogTrigger>Rename project</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename project</DialogTitle>
          <DialogDescription>Changes show on your public page.</DialogDescription>
        </DialogHeader>
        <label>
          Name
          <input defaultValue="Acme dashboard" />
        </label>
        {props.children}
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <DialogClose variant="default">Save</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe.each(eachPrimitive(implementations))("US-CMP-12 Dialog (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("moves focus inside when it opens and makes the page behind inert", async () => {
    const user = userEvent.setup();
    renderIn(
      <>
        <button type="button">Outside</button>
        <Rename />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    const dialog = await screen.findByRole("dialog", { name: "Rename project" });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    expect(dialog).toHaveAccessibleDescription("Changes show on your public page.");
    // The page behind leaves the accessibility tree.
    await waitFor(() => expect(screen.queryByRole("button", { name: "Outside" })).toBeNull());
  });

  it("keeps Tab inside the dialog", async () => {
    const user = userEvent.setup();
    renderIn(<Rename />);
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    const dialog = await screen.findByRole("dialog");
    for (let i = 0; i < 6; i++) {
      await user.tab();
      // Base UI moves focus on from its edge guards a moment later.
      await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    }
  });

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderIn(<Rename onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Rename project" });
    await user.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes from the close button and from a footer action", async () => {
    const user = userEvent.setup();
    renderIn(<Rename />);
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    await user.click(await screen.findByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("can be controlled", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = renderIn(<Rename open={false} onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(
      <PrimitivesProvider value={primitive}>
        <Rename open onOpenChange={onOpenChange} />
      </PrimitivesProvider>,
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it.each([
    ["sm", "max-w-100"],
    ["md", "max-w-130"],
    ["lg", "max-w-180"],
    ["full", "size-full"],
  ] as const)("uses the %s width", async (size, width) => {
    renderIn(<Rename defaultOpen size={size} adaptive="dialog" />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("data-size", size);
    expect(dialog.className.split(" ")).toContain(width);
  });

  it('opens as a bottom drawer under 640 px with adaptive="auto"', async () => {
    stubScreen(true);
    const user = userEvent.setup();
    renderIn(<Rename />);
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    const dialog = await screen.findByRole("dialog", { name: "Rename project" });
    expect(dialog).toHaveAttribute("data-slot", "drawer-content");
    expect(dialog.querySelector("[data-slot=drawer-handle]")).not.toBeNull();
    // The drawer has a handle instead of a close button.
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays a centred dialog on desktops and when adaptive is dialog", async () => {
    stubScreen(false);
    const { unmount } = renderIn(<Rename defaultOpen />);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-slot", "dialog-content");
    unmount();
    stubScreen(true);
    renderIn(<Rename defaultOpen adaptive="dialog" />);
    expect(await screen.findByRole("dialog")).toHaveAttribute("data-slot", "dialog-content");
  });

  it("warns in development when there is no DialogTitle", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderIn(
      <Dialog defaultOpen>
        <DialogContent>
          <p>No title here</p>
        </DialogContent>
      </Dialog>,
    );
    await screen.findByText("No title here");
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith(
        expect.stringMatching(/title is the dialog's accessible name/),
      ),
    );
  });

  it("doesn't warn when the dialog has a title", async () => {
    const warn = vi.spyOn(console, "warn");
    renderIn(<Rename defaultOpen />);
    await screen.findByRole("dialog");
    await act(async () => {});
    expect(warn).not.toHaveBeenCalledWith(expect.stringMatching(/accessible name/));
  });

  it("fades in from --dialog-enter-scale (98 %), and drops the scale with reduced motion", async () => {
    renderIn(<Rename defaultOpen adaptive="dialog" />);
    const classes = (await screen.findByRole("dialog")).className.split(" ");
    expect(classes).toContain("starting:opacity-0");
    expect(classes).toContain("motion-safe:starting:[scale:var(--dialog-enter-scale,0.98)]");
    expect(classes).toContain(
      "motion-safe:starting:[transform:translateY(var(--dialog-enter-y,0px))]",
    );
    expect(classes).toContain("duration-(--duration-base)");
    expect(classes).toContain("motion-reduce:duration-(--duration-fast)");
    expect(classes).toContain("ease-enter");
    // The scale and the rise only apply when motion is allowed; the fade always does.
    expect(
      classes
        .filter((c) => /dialog-enter-(scale|y)/.test(c))
        .every((c) => c.startsWith("motion-safe:")),
    ).toBe(true);
  });

  it("stacks nested dialogs, and Esc closes only the top one", async () => {
    const user = userEvent.setup();
    renderIn(
      <Dialog>
        <DialogTrigger>Edit page</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit page</DialogTitle>
          <Dialog>
            <DialogTrigger>Pick a colour</DialogTrigger>
            <DialogContent>
              <DialogTitle>Pick a colour</DialogTitle>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Edit page" }));
    await user.click(await screen.findByRole("button", { name: "Pick a colour" }));
    await screen.findByRole("dialog", { name: "Pick a colour" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Pick a colour" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Edit page" })).toBeInTheDocument();
  });

  it("scrolls a long body between a fixed header and footer", async () => {
    renderIn(
      <Dialog defaultOpen>
        <DialogContent closeButton={false}>
          <DialogHeader>
            <DialogTitle>Licence terms</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>Terms</p>
          </DialogBody>
          <DialogFooter>
            <DialogClose variant="default">I agree</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog");
    const body = dialog.querySelector("[data-slot=dialog-body]") as HTMLElement;
    expect(body.className).toMatch(/overflow-y-auto/);
    expect(body.className).toMatch(/flex-1/);
    expect(dialog.className).toMatch(/max-h-\[calc\(100%-2\*--spacing\(8\)\)\]/);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<Rename />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Rename project" }));
    await screen.findByRole("dialog");
    await act(async () => {});
    // The open dialog is portalled to the body; landmarks belong to the page, not the component.
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
