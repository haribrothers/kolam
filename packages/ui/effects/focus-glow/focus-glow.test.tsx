import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/button";
import { focusGlow } from "./focus-glow";

const css = readFileSync(path.resolve("effects/focus-glow/focus-glow.css"), "utf8");

let frames: FrameRequestCallback[] = [];
let stop: () => void = () => {};

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  stop = focusGlow.install();
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

const glow = () => document.querySelector<HTMLElement>('[data-slot="focus-glow"]');

/** Focuses the button as the keyboard would, so it matches :focus-visible. */
function keyboardFocus(button: HTMLElement) {
  const matches = button.matches.bind(button);
  button.matches = (selector: string) =>
    selector === ":focus-visible" ? document.activeElement === button : matches(selector);
  button.getBoundingClientRect = () => new DOMRect(100, 50, 120, 40);
  button.focus();
}

describe("US-MOT-39 focus-glow", () => {
  it("is a soft accent glow at 30% spreading 6 px beyond the ring, the ring unchanged", () => {
    expect(focusGlow).toMatchObject({ id: "focus-glow", reducedMotion: "still" });
    expect(css).toMatch(
      /border: calc\(var\(--focus-glow-size, 6px\) \/ 2\) solid\s+color-mix\(in srgb, var\(--focus-glow-color, var\(--accent\)\) 30%, transparent\)/,
    );
    expect(css).toMatch(/filter: blur\(calc\(var\(--focus-glow-size, 6px\) \/ 2\)\)/);
    render(<Button>Save</Button>);
    const button = screen.getByRole("button");
    const before = button.className;
    keyboardFocus(button);
    expect(button.className).toBe(before);
    expect(button.getAttribute("style")).toBeNull();
  });

  it("places the glow just outside the ring of the control with keyboard focus", () => {
    render(<Button>Save</Button>);
    keyboardFocus(screen.getByRole("button"));
    const element = glow();
    expect(element).toHaveAttribute("data-on");
    expect(element).toHaveAttribute("aria-hidden", "true");
    // The ring reaches 2 px of gap and 2 px of ring beyond the button.
    expect(element?.style.getPropertyValue("--focus-glow-x")).toBe("96px");
    expect(element?.style.getPropertyValue("--focus-glow-y")).toBe("46px");
    expect(element?.style.getPropertyValue("--focus-glow-w")).toBe("128px");
    expect(element?.style.getPropertyValue("--focus-glow-h")).toBe("48px");
  });

  it("goes when focus leaves, and never shows for a mouse focus", () => {
    render(
      <>
        <Button>Save</Button>
        <Button>Cancel</Button>
      </>,
    );
    keyboardFocus(screen.getByRole("button", { name: "Save" }));
    screen.getByRole("button", { name: "Save" }).blur();
    expect(glow()).not.toHaveAttribute("data-on");
    // Cancel focused without :focus-visible, as a click focuses it.
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const matches = cancel.matches.bind(cancel);
    cancel.matches = (selector: string) => selector !== ":focus-visible" && matches(selector);
    cancel.focus();
    expect(glow()).not.toHaveAttribute("data-on");
  });

  it("draws four brackets instead with --focus-glow-style: brackets", () => {
    expect(glow()?.querySelectorAll("[data-bracket]")).toHaveLength(4);
    render(<Button style={{ "--focus-glow-style": "brackets" } as never}>Save</Button>);
    keyboardFocus(screen.getByRole("button"));
    expect(glow()).toHaveAttribute("data-brackets");
    expect(css).toMatch(/\[data-slot="focus-glow"\]\[data-brackets\]::before \{\s+display: none;/);
  });

  it("is off in high contrast and shows still, with no fade, under reduced motion", () => {
    expect(css).toMatch(
      /@media \(prefers-contrast: more\), \(forced-colors: active\) \{\s+\[data-slot="focus-glow"\] \{\s+display: none;/,
    );
    expect(css).toMatch(/\[data-slot="focus-glow"\]\[data-contrast\] \{\s+display: none;/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[^}]*\{[^}]*transition: none;/);
    render(
      <div data-theme="high-contrast">
        <Button>Save</Button>
      </div>,
    );
    keyboardFocus(screen.getByRole("button"));
    expect(glow()).toHaveAttribute("data-contrast");
  });

  it("removes the glow element when it stops", () => {
    stop();
    expect(glow()).toBeNull();
    stop = () => {};
  });
});
