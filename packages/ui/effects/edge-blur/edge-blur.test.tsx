import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollArea } from "../../src/scroll-area";
import { edgeBlur, edgesWithMore } from "./edge-blur";

const css = readFileSync(path.resolve("effects/edge-blur/edge-blur.css"), "utf8");

let systemReduces = false;
let stop: () => void = () => {};

beforeEach(() => {
  systemReduces = false;
  // jsdom has no animations; the scroll area asks for them.
  Element.prototype.getAnimations ??= () => [];
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: systemReduces && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

const tall = {
  scrollLeft: 0,
  scrollWidth: 200,
  clientWidth: 200,
  scrollHeight: 600,
  clientHeight: 200,
};

/** Gives the viewport a scroll position the way the browser would lay it out. */
function scrolled(viewport: HTMLElement, top: number) {
  Object.defineProperties(viewport, {
    scrollHeight: { value: 600, configurable: true },
    clientHeight: { value: 200, configurable: true },
    scrollWidth: { value: 200, configurable: true },
    clientWidth: { value: 200, configurable: true },
    scrollTop: { value: top, configurable: true, writable: true },
  });
}

describe("US-MOT-39 edge-blur", () => {
  it("marks only the edges with more content past them", () => {
    const both = { edges: "both" as const, rtl: false };
    expect(edgesWithMore({ ...tall, scrollTop: 0 }, both)).toMatchObject({
      top: false,
      bottom: true,
    });
    expect(edgesWithMore({ ...tall, scrollTop: 200 }, both)).toMatchObject({
      top: true,
      bottom: true,
    });
    expect(edgesWithMore({ ...tall, scrollTop: 400 }, both)).toMatchObject({
      top: true,
      bottom: false,
    });
    expect(
      edgesWithMore({ ...tall, scrollTop: 200 }, { edges: "start", rtl: false }),
    ).toMatchObject({
      top: true,
      bottom: false,
    });
    expect(edgesWithMore({ ...tall, scrollTop: 200 }, { edges: "end", rtl: false })).toMatchObject({
      top: false,
      bottom: true,
    });
    // Sideways in a right-to-left page: the start is the right edge.
    const wide = {
      scrollTop: 0,
      scrollHeight: 200,
      clientHeight: 200,
      scrollWidth: 600,
      clientWidth: 200,
    };
    expect(edgesWithMore({ ...wide, scrollLeft: 0 }, { edges: "both", rtl: true })).toMatchObject({
      left: true,
      right: false,
    });
    expect(edgesWithMore({ ...wide, scrollLeft: 0 }, { edges: "start", rtl: true }).left).toBe(
      false,
    );
  });

  it("fades and blurs a ScrollArea's edge over 32 px, with three blurs growing toward the edge", () => {
    expect(edgeBlur).toMatchObject({ id: "edge-blur", reducedMotion: "still" });
    expect(css).toContain("--edge-blur-top: var(--edge-blur-size, 32px);");
    expect(css).toContain("--edge-blur-soft: blur(calc(var(--edge-blur-size, 32px) / 32));");
    expect(css).toContain("--edge-blur-mid: blur(calc(var(--edge-blur-size, 32px) / 16));");
    expect(css).toContain("--edge-blur-hard: blur(calc(var(--edge-blur-size, 32px) / 8));");
    expect(css).toMatch(
      /@supports not \(backdrop-filter: none\) \{\s+\[data-slot="edge-blur"\] \{\s+display: none;/,
    );
    const { container } = render(
      <ScrollArea className="h-50" aria-label="Notes">
        <p>Long notes</p>
      </ScrollArea>,
    );
    const root = container.querySelector('[data-slot="scroll-area"]') as HTMLElement;
    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement;
    scrolled(viewport, 0);
    stop = edgeBlur.install();
    expect(root).toHaveAttribute("data-edge-blur");
    expect(viewport).toHaveAttribute("data-edge-blur-scroller");
    expect(root).toHaveAttribute("data-edge-blur-bottom");
    expect(root).not.toHaveAttribute("data-edge-blur-top");
    const layers = root.querySelectorAll('[data-slot="edge-blur"]');
    expect(layers).toHaveLength(4);
    for (const layer of layers) expect(layer).toHaveAttribute("aria-hidden", "true");
  });

  it("clears the blur at an edge once the reader reaches that end", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
    const { container } = render(
      <ScrollArea className="h-50" aria-label="Notes">
        <p>Long notes</p>
      </ScrollArea>,
    );
    const root = container.querySelector('[data-slot="scroll-area"]') as HTMLElement;
    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement;
    scrolled(viewport, 200);
    stop = edgeBlur.install();
    expect(root).toHaveAttribute("data-edge-blur-top");
    expect(root).toHaveAttribute("data-edge-blur-bottom");
    viewport.scrollTop = 400;
    viewport.dispatchEvent(new Event("scroll"));
    expect(root).toHaveAttribute("data-edge-blur-top");
    expect(root).not.toHaveAttribute("data-edge-blur-bottom");
  });

  it("is a still fade with reduced motion, and removes everything when it stops", () => {
    systemReduces = true;
    expect(css).toMatch(/\[data-edge-blur-still\] > \[data-slot="edge-blur"\] \{\s+display: none;/);
    const { container } = render(
      <ScrollArea className="h-50" aria-label="Notes">
        <p>Long notes</p>
      </ScrollArea>,
    );
    const root = container.querySelector('[data-slot="scroll-area"]') as HTMLElement;
    scrolled(container.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement, 0);
    stop = edgeBlur.install();
    expect(root).toHaveAttribute("data-edge-blur-still");
    expect(root).toHaveAttribute("data-edge-blur-bottom");
    stop();
    stop = () => {};
    expect(root).not.toHaveAttribute("data-edge-blur");
    expect(root.querySelectorAll('[data-slot="edge-blur"]')).toHaveLength(0);
  });

  it("turns still when reduced motion is asked for around a scroll area already on the page", async () => {
    const { container } = render(
      <div data-testid="around">
        <ScrollArea className="h-50" aria-label="Notes">
          <p>Long notes</p>
        </ScrollArea>
      </div>,
    );
    const root = container.querySelector('[data-slot="scroll-area"]') as HTMLElement;
    scrolled(container.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement, 0);
    stop = edgeBlur.install();
    expect(root).not.toHaveAttribute("data-edge-blur-still");
    (container.firstElementChild as HTMLElement).setAttribute("data-reduced-motion", "always");
    await vi.waitFor(() => expect(root).toHaveAttribute("data-edge-blur-still"));
  });
});
