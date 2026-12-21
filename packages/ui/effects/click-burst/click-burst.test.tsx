import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/button";
import { clickBurst } from "./click-burst";

const css = readFileSync(path.resolve("effects/click-burst/click-burst.css"), "utf8");

let systemReduces = false;
let stop: () => void = () => {};

beforeEach(() => {
  systemReduces = false;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: systemReduces && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
  stop = clickBurst.install();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const bursts = () => [...document.querySelectorAll<HTMLElement>('[data-slot="click-burst"]')];
const press = (target: Element, x = 130, y = 60) =>
  target.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: x,
      clientY: y,
      button: 0,
      isPrimary: true,
    }),
  );

describe("US-MOT-39 click-burst", () => {
  it("draws short lines in the accent that fly over --duration-base", () => {
    expect(clickBurst).toMatchObject({ id: "click-burst", reducedMotion: "none" });
    expect(css).toMatch(/background: var\(--click-burst-color, var\(--accent\)\)/);
    expect(css).toMatch(/var\(--click-burst-duration, var\(--duration-base\)\)/);
  });

  it("bursts 8 lines from the press point, spread round it, and removes them after", () => {
    render(<Button>Save</Button>);
    press(screen.getByRole("button"), 130, 60);
    const [burst] = bursts();
    expect(burst?.style.left).toBe("130px");
    expect(burst?.style.top).toBe("60px");
    expect(burst).toHaveAttribute("aria-hidden", "true");
    const angles = [...(burst?.children ?? [])].map((line) =>
      Number.parseFloat((line as HTMLElement).style.getPropertyValue("--click-burst-angle")),
    );
    expect(angles).toHaveLength(8);
    expect((angles[1] ?? 0) - (angles[0] ?? 0)).toBeCloseTo(45);
    vi.advanceTimersByTime(260);
    expect(bursts()).toHaveLength(0);
  });

  it("takes 4 to 16 lines from --click-burst-lines", () => {
    render(
      <>
        <Button style={{ "--click-burst-lines": "12" } as never}>Twelve</Button>
        <Button style={{ "--click-burst-lines": "40" } as never}>Many</Button>
      </>,
    );
    press(screen.getByRole("button", { name: "Twelve" }));
    press(screen.getByRole("button", { name: "Many" }));
    expect(bursts().map((burst) => burst.children.length)).toEqual([12, 16]);
  });

  it("bursts from the centre on Enter or Space", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button");
    button.getBoundingClientRect = () => new DOMRect(100, 50, 120, 40);
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(bursts()[0]?.style.left).toBe("160px");
    expect(bursts()[0]?.style.top).toBe("70px");
  });

  it("never bursts on a disabled or busy button, or with reduced motion", () => {
    render(
      <>
        <Button disabled>Delete</Button>
        <Button loading>Saving</Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) press(button);
    expect(bursts()).toHaveLength(0);
    systemReduces = true;
    render(<Button>Save</Button>);
    press(screen.getByRole("button", { name: "Save" }));
    expect(bursts()).toHaveLength(0);
  });

  it("removes its lines and listeners when it stops", () => {
    render(<Button>Save</Button>);
    press(screen.getByRole("button"));
    stop();
    expect(bursts()).toHaveLength(0);
    press(screen.getByRole("button"));
    expect(bursts()).toHaveLength(0);
    stop = () => {};
  });
});
