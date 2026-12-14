import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Motion, MotionList } from "./index";

/** The page's IntersectionObservers, so a test can say what came into view. */
const observers: FakeObserver[] = [];

class FakeObserver {
  readonly targets = new Set<Element>();
  readonly options: IntersectionObserverInit | undefined;
  constructor(
    readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.options = options;
    observers.push(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
}

/** Reports the element as this far into a 1000 px screen. */
function scrollTo(target: Element, share: number) {
  const box = { width: 100, height: 100, top: 0, left: 0, right: 100, bottom: 100, x: 0, y: 0 };
  const rect = { ...box, height: 100 * share, bottom: 100 * share };
  for (const observer of observers) {
    if (!observer.targets.has(target)) continue;
    act(() =>
      observer.callback(
        [
          {
            target,
            isIntersecting: share > 0,
            intersectionRatio: share,
            intersectionRect: rect as DOMRectReadOnly,
            boundingClientRect: box as DOMRectReadOnly,
            rootBounds: { ...box, height: 1000, bottom: 1000 } as DOMRectReadOnly,
            time: 0,
          },
        ],
        observer as unknown as IntersectionObserver,
      ),
    );
  }
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("US-MOT-21", () => {
  it("waits hidden out of view and plays once 25% of it is in view, then stops watching", () => {
    render(
      <Motion preset="fade-up" trigger="in-view" data-testid="card">
        Card
      </Motion>,
    );
    const card = screen.getByTestId("card");
    expect(card).toHaveAttribute("data-motion-in-view", "waiting");
    scrollTo(card, 0.2);
    expect(card).toHaveAttribute("data-motion-in-view", "waiting");
    scrollTo(card, 0.25);
    expect(card).not.toHaveAttribute("data-motion-in-view");
    expect(observers.some((observer) => observer.targets.has(card))).toBe(false);
  });

  it("takes another amount", () => {
    render(
      <Motion preset="fade" trigger="in-view" amount={0.6} data-testid="card">
        Card
      </Motion>,
    );
    const card = screen.getByTestId("card");
    scrollTo(card, 0.5);
    expect(card).toHaveAttribute("data-motion-in-view", "waiting");
    scrollTo(card, 0.6);
    expect(card).not.toHaveAttribute("data-motion-in-view");
  });

  it("with once={false} waits again once it has left the screen", () => {
    render(
      <MotionList preset="fade-up" trigger="in-view" once={false} data-testid="list">
        <p>Row</p>
      </MotionList>,
    );
    const list = screen.getByTestId("list");
    scrollTo(list, 1);
    expect(list).not.toHaveAttribute("data-motion-in-view");
    scrollTo(list, 0.1);
    expect(list).not.toHaveAttribute("data-motion-in-view");
    scrollTo(list, 0);
    expect(list).toHaveAttribute("data-motion-in-view", "waiting");
    scrollTo(list, 1);
    expect(list).not.toHaveAttribute("data-motion-in-view");
  });

  it("shares one IntersectionObserver between every element on the page", () => {
    const before = observers.length;
    render(
      <>
        <Motion preset="fade" trigger="in-view">
          A
        </Motion>
        <Motion preset="fade" trigger="in-view" amount={0.8}>
          B
        </Motion>
        <MotionList preset="fade" trigger="in-view">
          <p>C</p>
        </MotionList>
      </>,
    );
    expect(observers.length - before).toBeLessThanOrEqual(1);
    const shared = observers.at(-1);
    expect(shared?.targets.size).toBeGreaterThanOrEqual(3);
  });

  it("never hides anything on the server, where the hidden state isn't applied", () => {
    const html = renderToString(
      <Motion preset="fade-up" trigger="in-view">
        Card
      </Motion>,
    );
    expect(html).toContain('data-motion="fade-up"');
    expect(html).not.toContain("data-motion-in-view");
    expect(html).not.toContain("opacity");
  });

  it("plays at once where IntersectionObserver isn't available", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(
      <Motion preset="fade" trigger="in-view" data-testid="card">
        Card
      </Motion>,
    );
    expect(screen.getByTestId("card")).not.toHaveAttribute("data-motion-in-view");
  });

  it("plays on mount by default", () => {
    render(
      <Motion preset="fade" data-testid="card">
        Card
      </Motion>,
    );
    expect(screen.getByTestId("card")).not.toHaveAttribute("data-motion-in-view");
  });
});
