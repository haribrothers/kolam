import { act, fireEvent, render, screen } from "@testing-library/react";
import { type MouseEvent, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  KolamWipe,
  PageTransition,
  type PageTransitionStyle,
  pageTransitionWait,
} from "./transition";

const root = document.documentElement;
const styles: PageTransitionStyle[] = ["fade", "slide", "wipe", "iris", "kolam"];

interface FakeTransition {
  updateCallbackDone: Promise<void>;
  skipTransition: ReturnType<typeof vi.fn>;
  finish: () => void;
}

let transitions: FakeTransition[] = [];

/** A browser with view transitions, whose transitions end when the test says so. */
function withViewTransitions() {
  Object.defineProperty(document, "startViewTransition", {
    configurable: true,
    value: (update: () => Promise<void>) => {
      let finish = () => {};
      const finished = new Promise<void>((done) => {
        finish = done;
      });
      const updateCallbackDone = Promise.resolve().then(update);
      const transition = {
        ready: updateCallbackDone,
        finished,
        updateCallbackDone,
        skipTransition: vi.fn(),
        finish,
      };
      transitions.push(transition);
      return transition;
    },
  });
}

function withoutViewTransitions() {
  Object.defineProperty(document, "startViewTransition", { configurable: true, value: undefined });
}

const systemReduces = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));

/** A small app with a router that announces each new page, as Next.js and React Router do. */
function App({ style, stuck = false }: { style?: PageTransitionStyle; stuck?: boolean }) {
  const [route, setRoute] = useState(location.pathname);
  const follow = (event: MouseEvent) => {
    event.preventDefault();
    if (stuck) return;
    history.pushState(null, "", "/journal");
    setRoute("/journal");
  };
  const title = route === "/journal" ? "Journal" : "Rooms";
  return (
    <>
      <PageTransition style={style} routeKey={route}>
        <a href="/journal" onClick={follow}>
          Read the journal
        </a>
        <h1>{title}</h1>
      </PageTransition>
      <div role="alert" aria-live="assertive">
        {route === "/journal" ? title : ""}
      </div>
    </>
  );
}

const follow = () => fireEvent.click(screen.getByRole("link"));
const settle = () => act(async () => {});
const css = () =>
  [...document.querySelectorAll("style")].map((element) => element.textContent).join("");

beforeEach(() => {
  history.replaceState(null, "", "/rooms");
  systemReduces(false);
});
afterEach(async () => {
  // A change the test left open ends here, so its marks don't stay on the page.
  for (const transition of transitions) transition.finish();
  await act(async () => {});
  transitions = [];
  vi.unstubAllGlobals();
  vi.useRealTimers();
  withoutViewTransitions();
  root.removeAttribute("dir");
});

describe("US-MOT-37 PageTransition", () => {
  it("fades the old page out and the new one in through a view transition", async () => {
    withViewTransitions();
    render(<App />);
    follow();
    // The old page is held until the browser has its picture.
    expect(screen.getByRole("heading")).toHaveTextContent("Rooms");
    expect(root).toHaveAttribute("data-kolam-page", "fade");
    expect(css()).toContain("animation-duration:var(--duration-page)");
    await settle();
    expect(screen.getByRole("heading")).toHaveTextContent("Journal");
    expect(transitions[0]?.skipTransition).not.toHaveBeenCalled();
    await act(async () => transitions[0]?.finish());
    // Nothing is left on the page afterwards.
    expect(root).not.toHaveAttribute("data-kolam-page");
    expect(root.style.length).toBe(0);
  });

  it.each(["slide", "wipe", "iris"] as const)("takes the style %s", async (style) => {
    withViewTransitions();
    render(<App style={style} />);
    follow();
    expect(root).toHaveAttribute("data-kolam-page", style);
    expect(css()).toContain(`:root[data-kolam-page="${style}"]::view-transition-new(root)`);
    await settle();
    expect(screen.getByRole("heading")).toHaveTextContent("Journal");
    expect(document.querySelector("[data-kolam-wipe]")).toBeNull();
  });

  it("plays the kolam panel for style kolam, the same as KolamWipe", async () => {
    withViewTransitions();
    const own = render(<App style="kolam" />);
    follow();
    expect(root).toHaveAttribute("data-kolam-wipe-mode", "wipe");
    await settle();
    const panel = document.querySelector("[data-kolam-wipe]");
    expect(panel).toHaveAttribute("data-phase", "wipe");
    panel?.setAttribute("data-phase", "idle");
    const drawn = panel?.outerHTML;
    own.unmount();
    render(<KolamWipe routeKey="/rooms">Rooms</KolamWipe>);
    expect(document.querySelector("[data-kolam-wipe]")?.outerHTML).toBe(drawn);
  });

  it("slides the way the page reads", async () => {
    withViewTransitions();
    root.dir = "rtl";
    render(<App style="slide" />);
    follow();
    expect(root.style.getPropertyValue("--kolam-page-way")).toBe("-1");
    await settle();
  });

  it("opens the iris from the link that was followed", async () => {
    withViewTransitions();
    render(<App style="iris" />);
    screen.getByRole("link").getBoundingClientRect = () => new DOMRect(80, 20, 40, 20);
    follow();
    expect(root.style.getPropertyValue("--kolam-page-x")).toBe("100px");
    expect(root.style.getPropertyValue("--kolam-page-y")).toBe("30px");
    await settle();
  });

  it.each(["fade", "slide", "wipe", "iris"] as const)(
    "without view transitions, %s switches the page with nothing in between and no error",
    (style) => {
      withoutViewTransitions();
      const error = vi.spyOn(console, "error");
      render(<App style={style} />);
      follow();
      expect(screen.getByRole("heading")).toHaveTextContent("Journal");
      expect(root).not.toHaveAttribute("data-kolam-page");
      expect(root).not.toHaveAttribute("data-kolam-wipe-mode");
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    },
  );

  it.each(styles)("is a short fade with reduced motion for %s", async (style) => {
    systemReduces(true);
    withViewTransitions();
    render(<App style={style} />);
    follow();
    expect(root).toHaveAttribute("data-kolam-wipe-mode", "fade");
    expect(root).not.toHaveAttribute("data-kolam-page");
    expect(css()).toContain("animation-duration:var(--duration-fast)");
    await settle();
  });

  it("leaves the framework's announcement of the new page in place", async () => {
    withViewTransitions();
    render(<App style="slide" />);
    follow();
    await settle();
    await act(async () => transitions[0]?.finish());
    expect(screen.getByRole("alert")).toHaveTextContent("Journal");
  });

  it("skips the transition when the new page takes over 3 s", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    withViewTransitions();
    render(<App style="wipe" stuck />);
    follow();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(pageTransitionWait - 50);
    });
    expect(transitions[0]?.skipTransition).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(transitions[0]?.skipTransition).toHaveBeenCalled();
  });
});
