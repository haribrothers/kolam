import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useRef, useState } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  DrawerTitle,
  DrawerTrigger,
  implementations,
} from ".";
import { settle, snapHeights } from "./styles";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

function SortBy(props: Partial<DrawerProps>) {
  return (
    <Drawer {...props}>
      <DrawerTrigger>Sort</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Sort by</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <button type="button">Newest</button>
          <button type="button">Oldest</button>
          <button type="button">Name</button>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

/** Swipes an element down quickly with a pointer, as a finger would. */
function swipe(element: Element, from: number, to: number, steps = 5) {
  const at = (clientY: number) => ({ pointerId: 1, button: 0, clientY });
  fireEvent.pointerDown(element, at(from));
  for (let i = 1; i <= steps; i++)
    fireEvent.pointerMove(element, at(from + ((to - from) * i) / steps));
  fireEvent.pointerUp(element, at(to));
}

describe("US-CMP-13 Drawer snap points and swipes", () => {
  it("turns fractions, pixels and rems into heights, capped at 90 % of the screen", () => {
    expect(snapHeights([0.5, 1], 800)).toEqual([400, 720]);
    expect(snapHeights(["148px", "20rem", 300], 800, 16)).toEqual([148, 300, 320]);
    expect(snapHeights(["50%", "nonsense"], 800)).toEqual([400]);
  });

  it("settles at full when the handle is dragged up past the half point", () => {
    const heights = [400, 720];
    // A slow drag up from 400 to 600 visible pixels: nearest is full.
    expect(settle(heights, 600, 0)).toBe(1);
    // A short drag up stays at half.
    expect(settle(heights, 450, 0)).toBe(0);
    // A quick flick up goes to the next height even when it is short.
    expect(settle(heights, 450, -1)).toBe(1);
  });

  it("closes when swiped down", () => {
    // A flick down from the smallest height closes.
    expect(settle([400, 720], 380, 1)).toBe(-1);
    // A flick down from full goes to half.
    expect(settle([400, 720], 700, 1)).toBe(0);
    // A slow drag down by more than a quarter closes; less springs back.
    expect(settle([300], 200, 0)).toBe(-1);
    expect(settle([300], 260, 0)).toBe(0);
  });
});

describe.each(eachPrimitive(implementations))("US-CMP-13 Drawer (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  it("opens a modal panel from the bottom, sized by its content up to 90 %", async () => {
    const user = userEvent.setup();
    renderIn(<SortBy />);
    await user.click(screen.getByRole("button", { name: "Sort" }));
    const drawer = await screen.findByRole("dialog", { name: "Sort by" });
    const classes = drawer.className.split(" ");
    expect(classes).toContain("bottom-0");
    expect(classes).toContain("max-h-[90dvh]");
    // No fixed height: the content sets it.
    expect(drawer.style.height).toBe("");
    expect(document.querySelector("[data-slot=drawer-backdrop]")?.className).toMatch(/bg-scrim/);
    await waitFor(() => expect(drawer).toContainElement(document.activeElement as HTMLElement));
  });

  it("closes when the handle is swiped down", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderIn(<SortBy onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Sort" }));
    const drawer = await screen.findByRole("dialog");
    const handle = drawer.querySelector("[data-slot=drawer-handle]") as HTMLElement;
    act(() => swipe(handle, 100, 400));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("follows the handle while dragging, then springs back after a short drag", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    renderIn(<SortBy defaultOpen />);
    const drawer = await screen.findByRole("dialog");
    const handle = drawer.querySelector("[data-slot=drawer-handle]") as HTMLElement;
    act(() => {
      fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: 100 });
      fireEvent.pointerMove(handle, { pointerId: 1, clientY: 150 });
    });
    expect(drawer).toHaveAttribute("data-dragging");
    expect(drawer.style.getPropertyValue("--drawer-offset")).toBe("50px");
    // Holding still before letting go is not a flick.
    await new Promise((resolve) => setTimeout(resolve, 150));
    act(() => {
      fireEvent.pointerUp(handle, { pointerId: 1, clientY: 150 });
    });
    expect(drawer).not.toHaveAttribute("data-dragging");
    expect(drawer.style.getPropertyValue("--drawer-offset")).toBe("0px");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("opens at the first snap point and settles at full when dragged up past half", async () => {
    vi.stubGlobal("innerHeight", 800);
    renderIn(<SortBy defaultOpen snapPoints={[0.5, 1]} />);
    const drawer = await screen.findByRole("dialog");
    // Full is 90 % of the 800 px screen; half shows 400 px of it.
    await waitFor(() => expect(drawer.style.height).toBe("720px"));
    expect(drawer).toHaveAttribute("data-snap-index", "0");
    expect(drawer.style.getPropertyValue("--drawer-offset")).toBe("320px");
    const handle = drawer.querySelector("[data-slot=drawer-handle]") as HTMLElement;
    act(() => {
      fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientY: 400 });
      fireEvent.pointerMove(handle, { pointerId: 1, clientY: 200 });
      fireEvent.pointerUp(handle, { pointerId: 1, clientY: 200 });
    });
    expect(drawer).toHaveAttribute("data-snap-index", "1");
    expect(drawer.style.getPropertyValue("--drawer-offset")).toBe("0px");
    vi.unstubAllGlobals();
  });

  it("moves between snap points by clicking the handle or with its arrow keys", async () => {
    vi.stubGlobal("innerHeight", 800);
    const user = userEvent.setup();
    renderIn(<SortBy defaultOpen snapPoints={[0.5, 1]} />);
    const drawer = await screen.findByRole("dialog");
    await waitFor(() => expect(drawer.style.height).toBe("720px"));
    await user.click(screen.getByRole("button", { name: "Expand drawer" }));
    expect(drawer).toHaveAttribute("data-snap-index", "1");
    await user.click(screen.getByRole("button", { name: "Collapse drawer" }));
    expect(drawer).toHaveAttribute("data-snap-index", "0");
    screen.getByRole("button", { name: "Expand drawer" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(drawer).toHaveAttribute("data-snap-index", "1");
    await user.keyboard("{ArrowDown}");
    expect(drawer).toHaveAttribute("data-snap-index", "0");
    vi.unstubAllGlobals();
  });

  it("keeps a handle without snap points out of the accessibility tree", async () => {
    renderIn(<SortBy defaultOpen />);
    const drawer = await screen.findByRole("dialog");
    const handle = drawer.querySelector("[data-slot=drawer-handle]");
    expect(handle).toHaveAttribute("aria-hidden", "true");
    expect(handle).not.toHaveAttribute("tabindex");
  });

  it("keeps its footer above the bottom safe area", async () => {
    renderIn(<SortBy defaultOpen />);
    const drawer = await screen.findByRole("dialog");
    expect(drawer.className.split(" ")).toContain("pb-[env(safe-area-inset-bottom)]");
    const footer = drawer.querySelector("[data-slot=drawer-footer]") as HTMLElement;
    expect(drawer.lastElementChild?.contains(footer) || drawer.contains(footer)).toBe(true);
  });

  it("slides at the slow duration, and fades quickly instead with reduced motion", async () => {
    renderIn(<SortBy defaultOpen />);
    const classes = (await screen.findByRole("dialog")).className.split(" ");
    expect(classes).toContain("duration-(--duration-slow)");
    expect(classes).toContain(
      "motion-safe:starting:translate-y-[var(--sheet-enter-distance,100%)]",
    );
    expect(classes).toContain("motion-reduce:duration-(--duration-fast)");
    expect(classes).toContain("motion-reduce:starting:opacity-0");
  });

  it("closes on Esc and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderIn(<SortBy />);
    const trigger = screen.getByRole("button", { name: "Sort" });
    await user.click(trigger);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("leaves the page interactive with no scrim when non-modal", async () => {
    const user = userEvent.setup();
    const onPage = vi.fn();
    renderIn(
      <>
        <button type="button" onClick={onPage}>
          Add to cart
        </button>
        <SortBy modal={false} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Sort" }));
    await screen.findByRole("dialog");
    expect(document.querySelector("[data-slot=drawer-backdrop]")).toBeNull();
    // The page stays in the accessibility tree and keeps working.
    const outside = screen.getByRole("button", { name: "Add to cart" });
    await user.click(outside);
    expect(onPage).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("reports the snap point it settles at, and names its handle as asked", async () => {
    vi.stubGlobal("innerHeight", 800);
    const user = userEvent.setup();
    const onSnapChange = vi.fn();
    renderIn(
      <Drawer defaultOpen snapPoints={[0.5, 1]} onSnapChange={onSnapChange}>
        <DrawerContent
          aria-label="Filters"
          handleLabels={{ expand: "Expand filters", collapse: "Shrink filters" }}
        >
          <DrawerBody>Filters</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await waitFor(() => expect(onSnapChange).toHaveBeenLastCalledWith(0));
    await user.click(screen.getByRole("button", { name: "Expand filters" }));
    expect(onSnapChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole("button", { name: "Shrink filters" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("drags from a header marked as a drag area, but not from its buttons", async () => {
    vi.stubGlobal("innerHeight", 800);
    renderIn(
      <Drawer defaultOpen snapPoints={[0.5, 1]}>
        <DrawerContent aria-label="Filters">
          <DrawerHeader dragArea>
            <button type="button">Reset</button>
          </DrawerHeader>
          <DrawerBody>Filters</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    const drawer = await screen.findByRole("dialog");
    await waitFor(() => expect(drawer.style.height).toBe("720px"));
    const header = drawer.querySelector("[data-slot=drawer-header]") as HTMLElement;
    expect(header).toHaveAttribute("data-drag-area");
    act(() => {
      fireEvent.pointerDown(screen.getByRole("button", { name: "Reset" }), {
        pointerId: 1,
        button: 0,
        clientY: 400,
      });
    });
    expect(drawer).not.toHaveAttribute("data-dragging");
    act(() => {
      fireEvent.pointerDown(header, { pointerId: 2, button: 0, clientY: 400 });
      fireEvent.pointerMove(header, { pointerId: 2, clientY: 200 });
      fireEvent.pointerUp(header, { pointerId: 2, clientY: 200 });
    });
    expect(drawer).toHaveAttribute("data-snap-index", "1");
    // A drag from the header doesn't swallow the handle's next click.
    act(() => {
      (drawer.querySelector("[data-slot=drawer-handle]") as HTMLElement).click();
    });
    expect(drawer).toHaveAttribute("data-snap-index", "0");
    vi.unstubAllGlobals();
  });

  it("focuses the given elements when it opens and closes", async () => {
    const user = userEvent.setup();
    function Panel() {
      const [open, setOpen] = useState(false);
      const toggle = useRef<HTMLButtonElement>(null);
      const second = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button type="button" ref={toggle} onClick={() => setOpen(!open)}>
            Filters
          </button>
          <Drawer open={open} onOpenChange={setOpen} modal={false}>
            <DrawerContent
              id="filters-panel"
              aria-label="Filters"
              initialFocus={second}
              finalFocus={toggle}
            >
              <DrawerBody>
                <button type="button">First</button>
                <button type="button" ref={second}>
                  Second
                </button>
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        </>
      );
    }
    renderIn(<Panel />);
    await user.click(screen.getByRole("button", { name: "Filters" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Second" })).toHaveFocus());
    expect(screen.getByRole("dialog", { name: "Filters" })).toHaveAttribute("id", "filters-panel");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("button", { name: "Filters" })).toHaveFocus());
  });

  it("has no axe violations, closed and open", async () => {
    const user = userEvent.setup();
    const { container } = renderIn(<SortBy />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Sort" }));
    await screen.findByRole("dialog");
    await act(async () => {});
    const open = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(open.violations).toEqual([]);
  });
});
