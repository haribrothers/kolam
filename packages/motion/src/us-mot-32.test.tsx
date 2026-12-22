import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionConfig } from "./index";
import { MotionLayout } from "./layout";

// jsdom lays nothing out, so each element says where it is.
let places = new Map<string, [left: number, top: number, width: number, height: number]>();
beforeEach(() => {
  document.documentElement.style.setProperty("--spring-gentle", "260 30");
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const [left, top, width, height] = places.get(this.dataset.testid ?? "") ?? [0, 0, 0, 0];
    return { left, top, width, height } as DOMRect;
  });
});
afterEach(() => {
  places = new Map();
  document.documentElement.removeAttribute("style");
  vi.restoreAllMocks();
});

/** Lets a change be looked at, which happens once everything in it is on the page. */
const settled = () => act(async () => {});
/** The element itself, not its picture on the way. */
const real = (name: string) =>
  document.querySelector<HTMLElement>(`body > div:not([data-motion-ghost]) [data-testid=${name}]`);
const ghost = () => document.querySelector<HTMLElement>("[data-motion-ghost]");

function Post({ open, card = true }: { open: boolean; card?: boolean }) {
  return (
    <>
      {card ? (
        <MotionLayout id="post-42" data-testid="card">
          Card
        </MotionLayout>
      ) : null}
      {open ? (
        <MotionLayout id="post-42" data-testid="dialog">
          Dialog
        </MotionLayout>
      ) : null}
    </>
  );
}

describe("US-MOT-32 MotionLayout", () => {
  beforeEach(() => {
    places.set("card", [10, 20, 100, 50]);
    places.set("dialog", [200, 100, 400, 200]);
  });

  it("moves and resizes an element into the other one with its id, and back when that goes", async () => {
    const { rerender } = render(<Post open={false} />);
    await settled();
    rerender(<Post open />);
    // It sets off from the card's place and size, on transforms alone.
    await waitFor(() => expect(ghost()).not.toBeNull());
    expect(ghost()?.style.transform).toBe("translate(10px, 20px) scale(0.25)");
    expect(ghost()).toHaveAttribute("aria-hidden", "true");
    expect(real("dialog")?.style.opacity).toBe("0");
    await waitFor(() => expect(ghost()).toBeNull(), { timeout: 4000 });
    expect(real("dialog")?.style.opacity).toBe("");
    rerender(<Post open={false} />);
    await waitFor(() => expect(ghost()?.style.transform).toBe("translate(200px, 100px) scale(4)"));
    await waitFor(() => expect(ghost()).toBeNull(), { timeout: 4000 });
    expect(real("card")?.style.opacity).toBe("");
  });

  it("slides children that change order to their new places", async () => {
    places.set("a", [0, 0, 100, 40]);
    places.set("b", [0, 50, 100, 40]);
    const list = (order: string[]) => (
      <MotionLayout as="ul">
        {order.map((id) => (
          <li key={id} data-testid={id}>
            {id}
          </li>
        ))}
      </MotionLayout>
    );
    const { rerender } = render(list(["a", "b"]));
    // The new places are read once React has changed the page.
    const read = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
    const before = read.getMockImplementation() as (this: HTMLElement) => DOMRect;
    read.mockImplementation(function (this: HTMLElement) {
      const first = this.parentElement?.firstElementChild === this;
      return this.tagName === "LI"
        ? ({ left: 0, top: first ? 0 : 50, width: 100, height: 40 } as DOMRect)
        : before.call(this);
    });
    rerender(list(["b", "a"]));
    expect(screen.getByTestId("a").style.transform).toBe("translate(0px, -50px)");
    expect(screen.getByTestId("b").style.transform).toBe("translate(0px, 50px)");
    await waitFor(() => expect(screen.getByTestId("a").style.transform).toMatch(/^(none|)$/), {
      timeout: 4000,
    });
  });

  it("moves nothing under reduced motion", async () => {
    const shown = (open: boolean) => (
      <MotionConfig reducedMotion="always">
        <Post open={open} />
      </MotionConfig>
    );
    const { rerender } = render(shown(false));
    rerender(shown(true));
    await act(() => new Promise((done) => setTimeout(done, 60)));
    expect(ghost()).toBeNull();
    expect(screen.getByTestId("dialog").style.opacity).toBe("");
  });

  it("goes nowhere when the card is no longer on the page", async () => {
    const { rerender } = render(<Post open />);
    await waitFor(() => expect(ghost()).toBeNull(), { timeout: 4000 });
    rerender(<Post open card={false} />);
    await waitFor(() => expect(ghost()).toBeNull(), { timeout: 4000 });
    rerender(<Post open={false} card={false} />);
    await act(() => new Promise((done) => setTimeout(done, 60)));
    expect(ghost()).toBeNull();
  });

  it("warns in development about an id that is used more than twice", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <MotionLayout id="same">1</MotionLayout>
        <MotionLayout id="same">2</MotionLayout>
        <MotionLayout id="same">3</MotionLayout>
      </>,
    );
    await waitFor(() => expect(warn).toHaveBeenCalledWith(expect.stringContaining('"same"')));
  });
});
