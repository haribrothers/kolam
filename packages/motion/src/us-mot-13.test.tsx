import { act, fireEvent, render, screen } from "@testing-library/react";
import { type MouseEvent, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionConfig } from "./config";
import { KolamWipe, kolamWipeWait } from "./transition";

/** A view transition as the browser hands it back, run by hand. */
interface FakeTransition {
  ready: Promise<void>;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition: ReturnType<typeof vi.fn>;
  finish: () => void;
}

let transitions: FakeTransition[] = [];

/** A browser with view transitions: the update runs after the old page is captured. */
function withViewTransitions() {
  transitions = [];
  const start = vi.fn((update?: () => Promise<void> | void) => {
    let finish = () => {};
    const finished = new Promise<void>((done) => {
      finish = done;
    });
    const updateCallbackDone = Promise.resolve().then(() => update?.());
    const transition: FakeTransition = {
      ready: updateCallbackDone.then(() => {}),
      finished,
      updateCallbackDone: updateCallbackDone.then(() => {}),
      skipTransition: vi.fn(),
      finish,
    };
    transitions.push(transition);
    return transition;
  });
  Object.defineProperty(document, "startViewTransition", { configurable: true, value: start });
  return start;
}

function withoutViewTransitions() {
  Object.defineProperty(document, "startViewTransition", { configurable: true, value: undefined });
}

function systemReduces(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

/**
 * A small app with a client-side router, as Next.js and React Router give one: its links follow
 * the route in history and render the page for it. `stuck` leaves the route where it is, as a
 * page whose data never arrives.
 */
function App({ keyed = true, stuck = false }: { keyed?: boolean; stuck?: boolean }) {
  const [route, setRoute] = useState(location.pathname);
  const go = (to: string) => (event: MouseEvent) => {
    // Like a router's link: a modified or middle click is the browser's to handle.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (stuck) return;
    history.pushState(null, "", to);
    setRoute(to);
  };
  return (
    <KolamWipe routeKey={keyed ? route : undefined}>
      <nav>
        <a href="/projects" onClick={go("/projects")}>
          Projects
        </a>
        <a href="/settings" onClick={go("/settings")}>
          Settings
        </a>
        <a href="/settings#theme">Theme</a>
        <a href="https://example.com/">Elsewhere</a>
        <a href="/themes" target="_blank" rel="noreferrer">
          Themes
        </a>
      </nav>
      <h1>{route === "/settings" ? "Settings" : "Projects"}</h1>
    </KolamWipe>
  );
}

const panel = () => document.querySelector<HTMLElement>("[data-kolam-wipe]") as HTMLElement;
const root = document.documentElement;
const settle = () => act(async () => {});

beforeEach(() => {
  history.replaceState(null, "", "/projects");
  systemReduces(false);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  withoutViewTransitions();
  delete root.dataset.kolamWipeMode;
});

describe("US-MOT-13 KolamWipe", () => {
  it("renders the page and a hidden panel with the kolam line, out of the way", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    expect(panel()).toHaveAttribute("aria-hidden", "true");
    expect(panel()).toHaveAttribute("inert");
    expect(panel()).toHaveAttribute("data-phase", "idle");
    expect(panel().querySelectorAll("circle")).toHaveLength(5);
    expect(panel().querySelector("path")?.getAttribute("d")?.match(/M/g)).toHaveLength(1);
    const css = [...document.querySelectorAll("style")].map((style) => style.textContent).join("");
    // A panel in the foreground colour, the line in the accent, over --duration-page.
    expect(css).toContain("background:var(--foreground)");
    expect(css).toContain("stroke:var(--accent)");
    expect(css).toContain(
      "::view-transition-group(kolam-wipe){animation:kolam-wipe-pass var(--duration-page) var(--ease-in-out) both}",
    );
    // With reduced motion, a fade in --duration-fast.
    expect(css).toContain(
      ':root[data-kolam-wipe-mode="fade"]::view-transition-old(root),:root[data-kolam-wipe-mode="fade"]::view-transition-new(root){animation-duration:var(--duration-fast)}',
    );
  });

  it("plays the wipe through a view transition: the old page held, the link followed inside it", async () => {
    const start = withViewTransitions();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(root.dataset.kolamWipeMode).toBe("wipe");
    // The link waits until the old page is captured.
    expect(screen.getByRole("heading", { name: "Projects" })).toBeInTheDocument();
    await settle();
    // Then the router follows it, and the panel joins the new page as its own layer.
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(location.pathname).toBe("/settings");
    expect(panel()).toHaveAttribute("data-phase", "wipe");
    await act(async () => {
      await transitions[0]?.updateCallbackDone;
    });
    expect(transitions[0]?.skipTransition).not.toHaveBeenCalled();
    await act(async () => {
      transitions[0]?.finish();
    });
    expect(root.dataset.kolamWipeMode).toBeUndefined();
    expect(panel()).toHaveAttribute("data-phase", "idle");
  });

  it("becomes a fade with reduced motion: no panel", async () => {
    systemReduces(true);
    withViewTransitions();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(root.dataset.kolamWipeMode).toBe("fade");
    await settle();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(panel()).toHaveAttribute("data-phase", "idle");
  });

  it("follows MotionConfig too", async () => {
    withViewTransitions();
    render(
      <MotionConfig reducedMotion="always">
        <App />
      </MotionConfig>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(root.dataset.kolamWipeMode).toBe("fade");
    await settle();
  });

  it("leaves other clicks alone: modified, new tabs, other sites and jumps within the page", () => {
    const start = withViewTransitions();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }), { ctrlKey: true });
    fireEvent.click(screen.getByRole("link", { name: "Settings" }), { button: 1 });
    fireEvent.click(screen.getByRole("link", { name: "Themes" }));
    fireEvent.click(screen.getByRole("link", { name: "Elsewhere" }));
    fireEvent.click(screen.getByRole("link", { name: "Projects" }));
    expect(start).not.toHaveBeenCalled();
    expect(root.dataset.kolamWipeMode).toBeUndefined();
  });

  it("skips the wipe when the next page takes over 3 s to show", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    withViewTransitions();
    render(<App stuck />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(kolamWipeWait + 50);
    });
    expect(transitions[0]?.skipTransition).toHaveBeenCalled();
  });

  it("without a route key, waits for the address to change", async () => {
    withViewTransitions();
    render(<App keyed={false} />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    let done = false;
    transitions[0]?.updateCallbackDone.then(() => {
      done = true;
    });
    await settle();
    await act(async () => {
      await new Promise((wait) => setTimeout(wait, 40));
    });
    expect(location.pathname).toBe("/settings");
    expect(done).toBe(true);
    expect(transitions[0]?.skipTransition).not.toHaveBeenCalled();
  });

  it("without view transitions, covers the new page as it arrives and slides away", () => {
    withoutViewTransitions();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(panel()).toHaveAttribute("data-phase", "uncover");
    const css = [...document.querySelectorAll("style")].map((style) => style.textContent).join("");
    expect(css).toContain(
      '[data-kolam-wipe][data-phase="uncover"]{visibility:visible;animation:kolam-wipe-uncover calc(var(--duration-page)/2) var(--ease-in-out) both}',
    );
    fireEvent.animationEnd(panel());
    expect(panel()).toHaveAttribute("data-phase", "idle");
  });

  it("without view transitions and with reduced motion, just switches the page", () => {
    systemReduces(true);
    withoutViewTransitions();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(panel()).toHaveAttribute("data-phase", "idle");
  });

  it("does nothing on its first page", () => {
    render(<App />);
    expect(panel()).toHaveAttribute("data-phase", "idle");
  });
});
