import { eachPrimitive } from "@internal/testing/primitives";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, Toast, Toaster, toast } from ".";

const open = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=toast]:not([data-closing])")].filter(
    (element) => element.closest("[data-slot=toaster]"),
  );
const titles = () =>
  open().map((element) => element.querySelector("[data-slot=toast-title]")?.textContent);
const region = () => document.querySelector("[data-slot=toaster]") as HTMLElement;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe.each(eachPrimitive(implementations))("US-CMP-24 Toast (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderIn(<Toaster />);
  });
  afterEach(() => {
    act(() => toast.dismiss());
    vi.useRealTimers();
  });

  it("closes after 5 seconds when nothing interacts with it", () => {
    act(() => {
      toast({ title: "Changes saved", description: "Your theme is live." });
    });
    expect(screen.getByText("Changes saved")).toBeInTheDocument();
    expect(screen.getByText("Your theme is live.")).toBeInTheDocument();
    advance(4900);
    expect(titles()).toEqual(["Changes saved"]);
    advance(200);
    expect(open()).toHaveLength(0);
  });

  it("stays until closed or acted on when it has an action and no duration", async () => {
    const retry = vi.fn();
    act(() => {
      toast.error({
        title: "Couldn't upload logo.png",
        action: { label: "Retry", onClick: retry },
      });
    });
    advance(60_000);
    expect(titles()).toEqual(["Couldn't upload logo.png"]);
    fireEvent.click(screen.getByRole("button", { name: "Retry", hidden: true }));
    expect(retry).toHaveBeenCalledOnce();
    await waitFor(() => expect(open()).toHaveLength(0));
  });

  it("closes from its Close button", async () => {
    act(() => {
      toast({ title: "Changes saved" });
    });
    // Base UI hides the close button from screen readers until focus is in the region.
    fireEvent.click(open()[0]?.querySelector("button[aria-label=Close]") as HTMLElement);
    await waitFor(() => expect(open()).toHaveLength(0));
  });

  it("merges an identical toast raised within 1 second and restarts its timer", () => {
    act(() => {
      toast({ title: "Changes saved", description: "Your theme is live." });
    });
    advance(800);
    act(() => {
      toast({ title: "Changes saved", description: "Your theme is live." });
    });
    expect(open()).toHaveLength(1);
    advance(4900);
    expect(open()).toHaveLength(1);
    advance(200);
    expect(open()).toHaveLength(0);
  });

  it("shows a second toast when the same one comes more than 1 second later", () => {
    act(() => {
      toast({ title: "Changes saved" });
    });
    advance(1100);
    act(() => {
      toast({ title: "Changes saved" });
    });
    expect(open()).toHaveLength(2);
  });

  it("pauses its timer while hovered", () => {
    act(() => {
      toast({ title: "Changes saved" });
    });
    fireEvent.pointerEnter(region());
    advance(10_000);
    expect(open()).toHaveLength(1);
    fireEvent.pointerLeave(region());
    advance(4900);
    expect(open()).toHaveLength(1);
    advance(200);
    expect(open()).toHaveLength(0);
  });

  it("pauses its timer while focused", () => {
    act(() => {
      toast({ title: "Changes saved" });
    });
    act(() => (open()[0] as HTMLElement).focus());
    advance(10_000);
    expect(open()).toHaveLength(1);
    act(() => (open()[0] as HTMLElement).blur());
    advance(5100);
    expect(open()).toHaveLength(0);
  });

  it.each([
    ["F6", { key: "F6", code: "F6" }],
    ["Alt + T", { key: "t", code: "KeyT", altKey: true }],
  ])("moves focus into the region with %s", (_name, key) => {
    renderIn(<button type="button">Save</button>);
    act(() => {
      toast({ title: "Changes saved" });
    });
    screen.getByRole("button", { name: "Save" }).focus();
    fireEvent.keyDown(document.activeElement as Element, key);
    expect(region().contains(document.activeElement)).toBe(true);
  });

  it("turns the loading toast into success when the promise resolves", async () => {
    let resolve: (value: string) => void = () => {};
    const promise = new Promise<string>((r) => {
      resolve = r;
    });
    act(() => {
      void toast.promise(promise, {
        loading: "Publishing theme…",
        success: "Theme published",
        error: "Couldn’t publish the theme.",
      });
    });
    expect(titles()).toEqual(["Publishing theme…"]);
    expect(open()[0]).toHaveAttribute("data-variant", "loading");
    const loading = open()[0];
    advance(30_000);
    expect(titles()).toEqual(["Publishing theme…"]);
    await act(async () => resolve("ok"));
    expect(titles()).toEqual(["Theme published"]);
    expect(open()[0]).toBe(loading);
    expect(open()[0]).toHaveAttribute("data-variant", "success");
  });

  it("turns the loading toast into the error when the promise rejects", async () => {
    const promise = Promise.reject(new Error("offline"));
    act(() => {
      toast
        .promise(promise, {
          loading: "Publishing theme…",
          success: "Theme published",
          error: "Couldn’t publish the theme.",
        })
        .catch(() => {});
    });
    await act(async () => {});
    expect(titles()).toEqual(["Couldn’t publish the theme."]);
    expect(open()[0]).toHaveAttribute("data-variant", "error");
  });

  it("keeps 3 visible and folds the oldest behind the stack when a fourth arrives", () => {
    act(() => {
      for (const title of ["One", "Two", "Three"]) toast({ title, duration: 60_000 });
    });
    expect(open().filter((t) => !t.hasAttribute("data-limited"))).toHaveLength(3);
    act(() => {
      toast({ title: "3 members invited", duration: 60_000 });
    });
    const byTitle = (title: string) =>
      open().find((t) => t.textContent?.includes(title)) as HTMLElement;
    expect(byTitle("One")).toHaveAttribute("data-limited");
    expect(byTitle("One")).toHaveAttribute("inert");
    expect(byTitle("3 members invited")).not.toHaveAttribute("data-limited");
    expect(byTitle("3 members invited").style.getPropertyValue("--toast-scale")).toBe("1");
    expect(byTitle("Three").style.getPropertyValue("--toast-scale")).toBe("0.94");
    expect(byTitle("Two").style.getPropertyValue("--toast-scale")).toBe("0.88");
    const z = (title: string) => Number(byTitle(title).style.zIndex);
    expect(z("3 members invited")).toBeGreaterThan(z("Three"));
    expect(z("Three")).toBeGreaterThan(z("Two"));
  });

  it("has no axe violations", async () => {
    act(() => {
      toast.success({ title: "Changes saved", description: "Your theme is live." });
      toast.error({ title: "Couldn't upload", action: { label: "Retry", onClick: () => {} } });
    });
    vi.useRealTimers();
    expect((await axe(document.body)).violations).toEqual([]);
  });
});

describe.each(eachPrimitive(implementations))(
  "US-CMP-24 Toast drawn in place (%s)",
  (primitive) => {
    it("shows the icon, title, description and action without a region", async () => {
      const { container } = render(
        <PrimitivesProvider value={primitive}>
          <Toast
            variant="error"
            title="Couldn't upload logo.png"
            description="The file is over 10 MB."
            action={{ label: "Retry", onClick: () => {} }}
          />
        </PrimitivesProvider>,
      );
      expect(screen.getByText("Couldn't upload logo.png")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
      expect(container.querySelector("[data-slot=toast-icon] svg")).not.toBeNull();
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
