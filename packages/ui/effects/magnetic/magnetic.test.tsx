import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/button";
import { magnetic, magneticPull } from "./magnetic";

const css = readFileSync(path.resolve("effects/magnetic/magnetic.css"), "utf8");

let systemReduces = false;
let coarse = false;
let frames: FrameRequestCallback[] = [];
let clock = 0;
let stop: () => void = () => {};

beforeEach(() => {
  systemReduces = false;
  coarse = false;
  frames = [];
  clock = 0;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (systemReduces && query === "(prefers-reduced-motion: reduce)") ||
      (coarse && query === "(pointer: coarse)"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  stop = magnetic.install();
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

/** Runs animation frames 1/60 s apart. */
function run(count: number) {
  for (let index = 0; index < count; index += 1) {
    const now = frames;
    frames = [];
    clock += 1000 / 60;
    for (const callback of now) callback(clock);
  }
}

/** A button 100 × 40 px at 100, 100, less whatever the effect has moved it by. */
function placed(button: HTMLElement): HTMLElement {
  button.getBoundingClientRect = () => {
    const x = Number.parseFloat(button.style.getPropertyValue("--magnetic-x")) || 0;
    const y = Number.parseFloat(button.style.getPropertyValue("--magnetic-y")) || 0;
    return new DOMRect(100 + x, 100 + y, 100, 40);
  };
  return button;
}

function move(x: number, y: number, pointerType = "mouse") {
  document.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType }));
}

const offset = (button: HTMLElement) => ({
  x: Number.parseFloat(button.style.getPropertyValue("--magnetic-x")) || 0,
  y: Number.parseFloat(button.style.getPropertyValue("--magnetic-y")) || 0,
});

const box = { left: 100, top: 100, width: 100, height: 40 };

describe("US-MOT-39 magnetic", () => {
  it("is an effect named magnetic that does nothing with reduced motion", () => {
    expect(magnetic).toMatchObject({ id: "magnetic", name: "Magnetic", reducedMotion: "none" });
    expect(css).toContain("translate: var(--magnetic-x, 0px) var(--magnetic-y, 0px);");
  });

  it("pulls up to 6 px toward a pointer within 24 px, and not at all beyond", () => {
    const options = { reach: 24, pull: 6, away: false };
    // Over the button's right edge: the full pull to the right.
    expect(magneticPull(box, { x: 200, y: 120 }, options)).toEqual({ x: 6, y: 0 });
    // 12 px to its right: half the pull.
    expect(magneticPull(box, { x: 212, y: 120 }, options).x).toBeCloseTo(3);
    // 24 px away or more: none.
    expect(magneticPull(box, { x: 224, y: 120 }, options)).toEqual({ x: 0, y: 0 });
    expect(magneticPull(box, { x: 150, y: 40 }, options)).toEqual({ x: 0, y: 0 });
    const any = magneticPull(box, { x: 205, y: 145 }, options);
    expect(Math.hypot(any.x, any.y)).toBeLessThanOrEqual(6 * Math.SQRT2);
  });

  it("with away, leans from the pointer but is back in place by the time the pointer reaches it", () => {
    const options = { reach: 24, pull: 6, away: true };
    const near = magneticPull(box, { x: 212, y: 120 }, options);
    expect(near.x).toBeCloseTo(-6);
    expect(magneticPull(box, { x: 200, y: 120 }, options)).toEqual({ x: 0, y: 0 });
    expect(magneticPull(box, { x: 150, y: 120 }, options)).toEqual({ x: 0, y: 0 });
    // A pointer walking in from 30 px to the edge always finds the button within reach of it.
    for (let gap = 30; gap >= 0; gap -= 1) {
      const lean = magneticPull(box, { x: 200 + gap, y: 120 }, options);
      expect(Math.abs(lean.x)).toBeLessThanOrEqual(6);
      expect(200 + lean.x).toBeLessThanOrEqual(200 + gap);
    }
  });

  it("drifts a Button toward the pointer on a spring and springs back when it leaves", () => {
    render(<Button>Save changes</Button>);
    const button = placed(screen.getByRole("button"));
    move(205, 120);
    run(30);
    expect(button).toHaveAttribute("data-magnetic");
    const drifted = offset(button);
    expect(drifted.x).toBeGreaterThan(3.5);
    expect(drifted.x).toBeLessThanOrEqual(6.2);
    move(400, 400);
    run(60);
    expect(button).not.toHaveAttribute("data-magnetic");
    expect(button.style.getPropertyValue("--magnetic-x")).toBe("");
  });

  it("leans away with --magnetic-direction: away", () => {
    render(<Button style={{ "--magnetic-direction": "away" } as never}>Save changes</Button>);
    const button = placed(screen.getByRole("button"));
    move(212, 120);
    run(30);
    expect(offset(button).x).toBeLessThan(-3);
  });

  it("leaves disabled and busy buttons, touch and a coarse pointer alone", () => {
    render(
      <>
        <Button disabled>Delete</Button>
        <Button loading>Saving…</Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) placed(button);
    move(205, 120);
    run(20);
    for (const button of screen.getAllByRole("button")) {
      expect(button).not.toHaveAttribute("data-magnetic");
    }
    stop();
    render(<Button>Save</Button>);
    const button = placed(screen.getByRole("button", { name: "Save" }));
    stop = magnetic.install();
    move(205, 120, "touch");
    run(10);
    expect(button).not.toHaveAttribute("data-magnetic");
    coarse = true;
    stop();
    stop = magnetic.install();
    move(205, 120);
    run(10);
    expect(button).not.toHaveAttribute("data-magnetic");
  });

  it("does nothing with reduced motion", () => {
    systemReduces = true;
    render(<Button>Save changes</Button>);
    const button = placed(screen.getByRole("button"));
    move(205, 120);
    run(20);
    expect(button).not.toHaveAttribute("data-magnetic");
  });

  it("leaves the keyboard alone and puts every button back when it stops", () => {
    render(<Button>Save changes</Button>);
    const button = placed(screen.getByRole("button"));
    button.focus();
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    run(5);
    expect(button).not.toHaveAttribute("data-magnetic");
    move(205, 120);
    run(10);
    expect(button).toHaveAttribute("data-magnetic");
    stop();
    expect(button).not.toHaveAttribute("data-magnetic");
    expect(button.getAttribute("style") ?? "").not.toContain("--magnetic");
    stop = () => {};
  });
});
