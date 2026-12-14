import { readFileSync } from "node:fs";
import path from "node:path";
import { MotionConfig } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/button";
import { ThemeProvider } from "../../src/theme-provider";
import { ripple } from "./ripple";

// Read from the package root, where the tests run.
const css = readFileSync(path.resolve("effects/ripple/ripple.css"), "utf8");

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
  stop = ripple.install();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const inks = (within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>('[data-slot="ripple-ink"]'),
];

/** A button 120 × 40 px at 100, 50 on the page, as the browser would lay it out. */
function sized(button: HTMLElement): HTMLElement {
  button.getBoundingClientRect = () => new DOMRect(100, 50, 120, 40);
  return button;
}

function press(target: Element, at: { x: number; y: number } = { x: 130, y: 60 }, button = 0) {
  target.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      clientX: at.x,
      clientY: at.y,
      button,
      isPrimary: true,
    }),
  );
}

function key(target: Element, name: string, repeat = false) {
  target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: name, repeat }));
}

describe("US-MOT-17 ripple", () => {
  it("is an effect named ripple that plays nothing with reduced motion and needs no engine", () => {
    expect(ripple).toMatchObject({
      id: "ripple",
      name: "Ripple",
      description: "Ink spreads from where you press a button.",
      reducedMotion: "none",
    });
    expect(ripple.engines).toBeUndefined();
  });

  it("draws the ink in the button's text colour at 18%, for 520 ms on the standard easing", () => {
    expect(css).toContain("background: color-mix(in srgb, currentColor 18%, transparent);");
    expect(css).toMatch(
      /animation: kolam-ripple var\(--ripple-duration, calc\(var\(--duration-loop\) \* 0\.325\)\)\s+var\(--ease-standard\) both;/,
    );
    const loop = tokens.motion.duration.find((token) => token.name === "duration-loop");
    expect(Number.parseFloat(loop?.value ?? "") * 0.325).toBe(520);
  });

  it("spreads ink from the press point, far enough to reach the furthest corner", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    press(button, { x: 130, y: 60 });
    const [ink] = inks(button);
    // 30 px across and 10 px down the button; the far corner is 90 px across and 30 px down.
    const radius = Math.ceil(Math.hypot(90, 30));
    expect(ink?.style.left).toBe(`${30 - radius}px`);
    expect(ink?.style.top).toBe(`${10 - radius}px`);
    expect(ink?.style.width).toBe(`${radius * 2}px`);
    expect(ink?.style.height).toBe(`${radius * 2}px`);
    expect(ink?.parentElement).toBe(button);
  });

  it("spreads from the press point when the press lands on something inside the button", () => {
    render(<Button startIcon={<svg data-testid="icon" />}>Save</Button>);
    const button = sized(screen.getByRole("button"));
    press(screen.getByTestId("icon"), { x: 110, y: 70 });
    const [ink] = inks(button);
    const radius = Math.ceil(Math.hypot(110, 20));
    expect(ink?.style.left).toBe(`${10 - radius}px`);
    expect(ink?.style.top).toBe(`${20 - radius}px`);
  });

  it.each(["Enter", " "])("spreads from the centre on a %j key press", (name) => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    key(button, name);
    const [ink] = inks(button);
    const radius = Math.ceil(Math.hypot(60, 20));
    expect(ink?.style.left).toBe(`${60 - radius}px`);
    expect(ink?.style.top).toBe(`${20 - radius}px`);
    expect(ink?.style.width).toBe(`${radius * 2}px`);
  });

  it("ignores other keys, a held key repeating and other mouse buttons", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    key(button, "a");
    key(button, "Tab");
    key(button, "Enter", true);
    press(button, { x: 130, y: 60 }, 2);
    expect(inks()).toHaveLength(0);
  });

  it("removes the ink after 520 ms", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    press(button);
    vi.advanceTimersByTime(519);
    expect(inks(button)).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(inks(button)).toHaveLength(0);
  });

  it("removes the ink when its animation ends", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    press(button);
    inks(button)[0]?.dispatchEvent(new Event("animationend"));
    expect(inks(button)).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-ripple");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("makes the button clip only while ink plays, and never sets overflow on it", () => {
    expect(css).toMatch(/\[data-slot="button"\]\[data-ripple\] \{\s+contain: paint;\s+\}/);
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    expect(button).not.toHaveAttribute("data-ripple");
    press(button);
    expect(button).toHaveAttribute("data-ripple");
    expect(button.style.overflow).toBe("");
    // A second press while the first still plays: the button clips until the last ink has gone.
    vi.advanceTimersByTime(300);
    press(button, { x: 200, y: 80 });
    expect(inks(button)).toHaveLength(2);
    vi.advanceTimersByTime(220);
    expect(inks(button)).toHaveLength(1);
    expect(button).toHaveAttribute("data-ripple");
    vi.advanceTimersByTime(300);
    expect(inks(button)).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-ripple");
    expect(button.getAttribute("style")).toBeNull();
  });

  it("shows no ink on a disabled button", () => {
    render(
      <>
        <Button disabled>Delete</Button>
        <Button aria-disabled="true">Archive</Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) {
      press(sized(button));
      key(button, "Enter");
    }
    expect(inks()).toHaveLength(0);
  });

  it("shows no ink on a busy button", () => {
    render(<Button loading>Saving…</Button>);
    const button = sized(screen.getByRole("button"));
    expect(button).toHaveAttribute("aria-busy", "true");
    press(button);
    key(button, " ");
    expect(inks()).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-ripple");
  });

  it("shows no ink when the system asks for reduced motion", () => {
    systemReduces = true;
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    press(button);
    key(button, "Enter");
    expect(inks()).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-ripple");
  });

  it("follows MotionConfig: always shows no ink, never ripples whatever the system says", () => {
    systemReduces = true;
    render(
      <>
        <MotionConfig reducedMotion="always">
          <Button>Reduced</Button>
        </MotionConfig>
        <MotionConfig reducedMotion="never">
          <Button>Kiosk</Button>
        </MotionConfig>
      </>,
    );
    press(sized(screen.getByRole("button", { name: "Reduced" })));
    expect(inks()).toHaveLength(0);
    press(sized(screen.getByRole("button", { name: "Kiosk" })));
    expect(inks()).toHaveLength(1);
    systemReduces = false;
    press(sized(screen.getByRole("button", { name: "Reduced" })));
    expect(inks()).toHaveLength(1);
  });

  it("hides the ink in CSS too where motion is reduced", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(css).toContain('[data-reduced-motion="always"] *) {\n  display: none;');
  });

  it("keeps the ink out of the button's name, size and focus", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button", { name: "Save changes" }));
    const classes = button.className;
    press(button);
    const [ink] = inks(button);
    expect(ink).toHaveAttribute("aria-hidden", "true");
    expect(ink?.textContent).toBe("");
    expect(ink?.tabIndex).toBe(-1);
    expect(screen.getByRole("button", { name: "Save changes" })).toBe(button);
    expect(button.className).toBe(classes);
    // In CSS the ink is out of the flow and takes no clicks.
    expect(css).toMatch(
      /\[data-slot="ripple-ink"\] \{\s+position: absolute;[^}]*pointer-events: none;/,
    );
  });

  it("ripples anything with the button's slot, and nothing else", () => {
    render(
      <>
        <a data-slot="button" href="/docs">
          Docs
        </a>
        <button type="button">Plain</button>
        <span data-slot="badge">New</span>
      </>,
    );
    press(sized(screen.getByRole("link")));
    expect(inks()).toHaveLength(1);
    press(screen.getByRole("button", { name: "Plain" }));
    press(screen.getByText("New"));
    expect(inks()).toHaveLength(1);
  });

  it("clean-up removes its listeners and any ink still playing", () => {
    render(<Button>Save changes</Button>);
    const button = sized(screen.getByRole("button"));
    press(button);
    expect(inks()).toHaveLength(1);
    stop();
    expect(inks()).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-ripple");
    expect(vi.getTimerCount()).toBe(0);
    press(button);
    key(button, "Enter");
    expect(inks()).toHaveLength(0);
  });

  it("runs through ThemeProvider, and stops when it leaves effects or the provider unmounts", () => {
    stop();
    const view = render(
      <ThemeProvider effects={[ripple]}>
        <Button>Save changes</Button>
      </ThemeProvider>,
    );
    const button = sized(screen.getByRole("button"));
    press(button);
    expect(inks()).toHaveLength(1);

    view.rerender(
      <ThemeProvider effects={[]}>
        <Button>Save changes</Button>
      </ThemeProvider>,
    );
    expect(inks()).toHaveLength(0);
    press(button);
    expect(inks()).toHaveLength(0);

    view.rerender(
      <ThemeProvider effects={[ripple]}>
        <Button>Save changes</Button>
      </ThemeProvider>,
    );
    press(button);
    expect(inks()).toHaveLength(1);
    view.unmount();
    expect(inks()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
