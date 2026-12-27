import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { SlideToConfirm } from ".";

const hint = "Press Enter to confirm, or hold Space. You can also drag the handle to the end.";
const handle = () => screen.getByRole("button", { name: "Slide to pay" });
const root = () => handle().closest("[data-slot=slide-to-confirm]") as HTMLElement;
const status = () => screen.getByRole("status", { hidden: false }) as HTMLElement;
const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));
/** A promise and the hands that settle it, to hold the action pending. */
function pending() {
  let settle!: { ok: () => void; fail: () => void };
  const promise = new Promise<void>((ok, fail) => {
    settle = { ok, fail: () => fail(new Error("declined")) };
  });
  return { promise, settle };
}
/** Drags the handle `by` px along the track and lets go. */
function drag(by: number, y = 0) {
  fireEvent.pointerDown(handle(), {
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    button: 0,
    pointerType: "mouse",
  });
  fireEvent.pointerMove(handle(), { pointerId: 1, clientX: by, clientY: y });
  fireEvent.pointerUp(handle(), { pointerId: 1, clientX: by, clientY: y });
}

// jsdom has no layout: give the track the default 320 px, so the handle travels 260 px.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => 320,
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
});
afterEach(() => {
  observeScreen.reset();
  vi.unstubAllGlobals();
});

describe("US-MOT-61 SlideToConfirm", () => {
  it("is a button named by its label, with the hint as its description", async () => {
    const { container } = render(<SlideToConfirm />);
    expect(handle()).toHaveAccessibleDescription(hint);
    expect(root()).toHaveTextContent("Slide to pay");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("runs onConfirm past 85%, shows the spinner while it is pending and the check with Paid when it resolves", async () => {
    const action = pending();
    const pay = vi.fn(() => action.promise);
    render(<SlideToConfirm onConfirm={pay} />);
    const control = root();
    drag(240);
    await wait(0);
    expect(pay).toHaveBeenCalledOnce();
    expect(handle()).toHaveAttribute("aria-busy", "true");
    expect(handle().querySelector("[data-slot=kolam-spinner]")).not.toBeNull();
    expect(status()).toHaveTextContent("Working");
    await act(async () => action.settle.ok());
    expect(control).toHaveAttribute("data-phase", "done");
    expect(control.querySelector("[data-slot=kolam-check]")).not.toBeNull();
    expect(control).toHaveTextContent("Paid");
    expect(status()).toHaveTextContent("Paid");
  });

  it("slides back and runs nothing when let go before the threshold", async () => {
    const pay = vi.fn();
    render(<SlideToConfirm onConfirm={pay} />);
    drag(120);
    await wait(900);
    expect(pay).not.toHaveBeenCalled();
    expect(handle().style.transform).toBe("translateX(0px)");
    // A tap does nothing either.
    fireEvent.click(handle(), { detail: 1 });
    expect(pay).not.toHaveBeenCalled();
  });

  it("confirms at once on Enter", async () => {
    const pay = vi.fn();
    render(<SlideToConfirm onConfirm={pay} />);
    fireEvent.keyDown(handle(), { key: "Enter" });
    await wait(0);
    expect(pay).toHaveBeenCalledOnce();
  });

  it("carries the handle to the end while Space is held for 600 ms, and sends it back when let go early", async () => {
    const pay = vi.fn();
    render(<SlideToConfirm onConfirm={pay} />);
    fireEvent.keyDown(handle(), { key: " " });
    await wait(200);
    fireEvent.keyUp(handle(), { key: " " });
    await wait(700);
    expect(pay).not.toHaveBeenCalled();
    fireEvent.keyDown(handle(), { key: " " });
    await wait(800);
    expect(pay).toHaveBeenCalledOnce();
  });

  it("moves in steps with the arrow keys, confirms on End, and Escape returns the handle", async () => {
    const pay = vi.fn();
    render(<SlideToConfirm onConfirm={pay} />);
    fireEvent.keyDown(handle(), { key: "ArrowRight" });
    fireEvent.keyDown(handle(), { key: "ArrowRight" });
    await wait(300);
    expect(handle().style.transform).toBe(`translateX(${0.2 * 260}px)`);
    fireEvent.keyDown(handle(), { key: "Escape" });
    await wait(900);
    expect(handle().style.transform).toBe("translateX(0px)");
    fireEvent.keyDown(handle(), { key: "End" });
    await wait(0);
    expect(pay).toHaveBeenCalledOnce();
  });

  it("shows the error label in danger and returns the handle when onConfirm rejects", async () => {
    const pay = vi.fn(() => Promise.reject(new Error("declined")));
    render(<SlideToConfirm onConfirm={pay} />);
    fireEvent.keyDown(handle(), { key: "Enter" });
    await wait(900);
    expect(root()).toHaveAttribute("data-phase", "error");
    expect(root()).toHaveTextContent("Payment didn't go through");
    expect(status()).toHaveTextContent("Payment didn't go through");
    expect(handle().style.transform).toBe("translateX(0px)");
    expect(handle()).not.toHaveAttribute("aria-disabled");
    // Ready to try again.
    fireEvent.keyDown(handle(), { key: "Enter" });
    await wait(0);
    expect(pay).toHaveBeenCalledTimes(2);
  });

  it("springs a sling forward and bursts pulli dots when pulled past 56 px and let go", async () => {
    // Pieces stay while their flight runs; this one never ends.
    const animate = vi.fn(() => ({ finished: new Promise(() => {}) }));
    Element.prototype.animate = animate as never;
    const pay = vi.fn();
    render(<SlideToConfirm style="sling" onConfirm={pay} />);
    drag(0, 30);
    await wait(900);
    expect(pay).not.toHaveBeenCalled();
    drag(0, 90);
    await wait(0);
    expect(pay).toHaveBeenCalledOnce();
    const burst = root().querySelectorAll("span.rounded-full");
    expect(burst.length).toBe(10);
    Reflect.deleteProperty(Element.prototype, "animate");
  });

  it("changes labels, colours and style with each preset; Delete uses danger for the handle", () => {
    const { rerender } = render(<SlideToConfirm preset="delete" />);
    const deleting = screen.getByRole("button", { name: "Slide to delete" });
    expect(deleting.style.backgroundColor).toBe("var(--danger)");
    rerender(<SlideToConfirm preset="send" />);
    expect(
      screen.getByRole("button", { name: "Pull back to send" }).closest("[data-style]"),
    ).toHaveAttribute("data-style", "sling");
    rerender(<SlideToConfirm preset="check-in" />);
    expect(screen.getByRole("button", { name: "Slide to check in" }).style.backgroundColor).toBe(
      "var(--accent)",
    );
  });

  it("jumps to the end with reduced motion, the spinner slowed and the check shown drawn", async () => {
    systemReduces(true);
    const action = pending();
    render(<SlideToConfirm onConfirm={() => action.promise} />);
    const control = root();
    fireEvent.keyDown(handle(), { key: "Enter" });
    await wait(0);
    expect(handle().style.transform).toBe("translateX(260px)");
    expect(handle().querySelector("[data-slot=kolam-spinner]")).toHaveAttribute("data-slow");
    await act(async () => action.settle.ok());
    expect(control.querySelector("[data-slot=kolam-check]")).toHaveAttribute("data-still");
  });
});
