import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { type HideOnScrollOptions, useHideOnScroll } from ".";
import { hideOnScrollPresets } from "./presets";

function App(options: HideOnScrollOptions) {
  const { ref, hidden } = useHideOnScroll<HTMLElement>(options);
  return (
    <>
      <header ref={ref} data-hidden={hidden}>
        <a href="#home">Home</a>
        <button type="button">Menu</button>
      </header>
      <main>
        <h1>Notes</h1>
        <a href="#more">More</a>
      </main>
    </>
  );
}

/** jsdom has no layout: the page is 4000 px long, seen 800 px at a time. */
beforeEach(() => {
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(4000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(56);
  window.scrollY = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const header = () => screen.getByRole("banner");
const away = () => header().getAttribute("data-hidden") === "true";
const scrollTo = (y: number) => {
  window.scrollY = y;
  fireEvent.scroll(window);
};

describe("US-MOT-37 useHideOnScroll", () => {
  it("slides the header up out of view past 64 px, and back on any scroll up", () => {
    render(<App />);
    scrollTo(40);
    expect(away()).toBe(false);
    scrollTo(64);
    expect(away()).toBe(false);
    scrollTo(90);
    expect(away()).toBe(true);
    // Its own height, and enough for its shadow.
    expect(header().style.translate).toBe("0px -68px");
    scrollTo(400);
    expect(away()).toBe(true);
    scrollTo(399);
    expect(away()).toBe(false);
    expect(header().style.translate).toBe("0px");
    expect(header().style.transition).toContain("var(--duration-slow)");
  });

  it("stays while focus is inside it, and comes back when focus reaches it", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.tab();
    expect(screen.getByRole("link", { name: "Home" })).toHaveFocus();
    scrollTo(500);
    expect(away()).toBe(false);
    act(() => screen.getByRole("link", { name: "More" }).focus());
    scrollTo(600);
    expect(away()).toBe(true);
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
    expect(away()).toBe(false);
  });

  it("stays while a menu it opened is open", () => {
    render(<App />);
    screen.getByRole("button", { name: "Menu" }).setAttribute("aria-expanded", "true");
    scrollTo(500);
    expect(away()).toBe(false);
  });

  it("never hides with reduced motion, and moves nothing", () => {
    systemReduces(true);
    render(<App />);
    scrollTo(500);
    expect(away()).toBe(false);
    expect(header().getAttribute("style") ?? "").toBe("");
  });

  it("isn't fooled by a page that bounces past its end", () => {
    render(<App />);
    scrollTo(3200);
    expect(away()).toBe(true);
    // Stretched past the end and settling back is no scroll up.
    scrollTo(3260);
    scrollTo(3200);
    expect(away()).toBe(true);
  });

  it("follows the element that scrolls, and leaves by the edge it sits at", () => {
    const { result } = renderHook(() => useHideOnScroll({ edge: "bottom", offset: 10 }));
    const box = document.createElement("div");
    const bar = document.createElement("div");
    box.style.overflowY = "auto";
    box.append(bar);
    document.body.append(box);
    vi.spyOn(box, "scrollHeight", "get").mockReturnValue(2000);
    vi.spyOn(box, "clientHeight", "get").mockReturnValue(300);
    act(() => result.current.ref(bar));
    box.scrollTop = 50;
    fireEvent.scroll(box);
    expect(result.current.hidden).toBe(true);
    expect(bar.style.translate).toBe("0px 68px");
    act(() => result.current.ref(null));
    expect(bar.style.translate).toBe("");
    box.remove();
  });

  it("takes its presets as their values written out", () => {
    for (const [preset, values] of Object.entries(hideOnScrollPresets)) {
      const styles = [{ preset } as HideOnScrollOptions, values].map((options) => {
        const { unmount } = render(<App {...options} />);
        scrollTo(300);
        const style = header().getAttribute("style");
        unmount();
        scrollTo(0);
        return style;
      });
      expect(styles[0], preset).toBe(styles[1]);
    }
  });

  it("keeps the header in the page for screen readers while it is out of view", async () => {
    render(<App />);
    scrollTo(500);
    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect((await axe(document.body)).violations).toEqual([]);
  });
});
