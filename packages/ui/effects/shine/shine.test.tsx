import { readFileSync } from "node:fs";
import path from "node:path";
import { MotionConfig } from "@kolamui/motion";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/button";
import { shine } from "./shine";

const css = readFileSync(path.resolve("effects/shine/shine.css"), "utf8");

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
  stop = shine.install();
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const sheens = () => [...document.querySelectorAll('[data-slot="shine-sheen"]')];
const hover = (target: Element, from: Element | null = null) =>
  target.dispatchEvent(
    new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse", relatedTarget: from }),
  );

describe("US-MOT-39 shine", () => {
  it("passes a white sheen once over --duration-slower, behind the label and clipped", () => {
    expect(shine).toMatchObject({ id: "shine", reducedMotion: "none" });
    expect(css).toMatch(/var\(--shine-color, white\)/);
    expect(css).toMatch(/animation: kolam-shine var\(--shine-duration, var\(--duration-slower\)\)/);
    expect(css).toMatch(/\[data-shining\] \{\s+contain: paint;/);
    expect(css).not.toMatch(/infinite/);
  });

  it("passes across a primary Button when it is hovered, once per hover", () => {
    render(<Button>Publish</Button>);
    const button = screen.getByRole("button");
    hover(button);
    expect(sheens()).toHaveLength(1);
    expect(sheens()[0]?.parentElement).toBe(button);
    expect(sheens()[0]).toHaveAttribute("aria-hidden", "true");
    // Moving onto its own label is the same hover.
    const label = document.createElement("span");
    button.append(label);
    hover(label, button);
    expect(sheens()).toHaveLength(1);
    sheens()[0]?.dispatchEvent(new Event("animationend"));
    expect(sheens()).toHaveLength(0);
    expect(button).not.toHaveAttribute("data-shining");
  });

  it("passes when a primary Button gets keyboard focus", () => {
    render(<Button>Publish</Button>);
    const button = screen.getByRole("button");
    const matches = button.matches.bind(button);
    button.matches = (selector: string) => selector === ":focus-visible" || matches(selector);
    button.focus();
    expect(sheens()).toHaveLength(1);
  });

  it("leaves outline, ghost, disabled and busy buttons plain, unless one is marked data-shine", () => {
    render(
      <>
        <Button variant="outline">Cancel</Button>
        <Button variant="ghost">More</Button>
        <Button disabled>Delete</Button>
        <Button loading>Saving</Button>
        <Button variant="outline" data-shine="">
          Try it
        </Button>
      </>,
    );
    for (const button of screen.getAllByRole("button")) hover(button);
    expect(sheens()).toHaveLength(1);
    expect(sheens()[0]?.parentElement).toHaveTextContent("Try it");
  });

  it("passes nothing with reduced motion, from the system or MotionConfig", () => {
    systemReduces = true;
    render(<Button>Publish</Button>);
    hover(screen.getByRole("button"));
    expect(sheens()).toHaveLength(0);
    systemReduces = false;
    render(
      <MotionConfig reducedMotion="always">
        <Button>Again</Button>
      </MotionConfig>,
    );
    hover(screen.getByRole("button", { name: "Again" }));
    expect(sheens()).toHaveLength(0);
  });

  it("removes its sheens and listeners when it stops", () => {
    render(<Button>Publish</Button>);
    hover(screen.getByRole("button"));
    stop();
    expect(sheens()).toHaveLength(0);
    hover(screen.getByRole("button"));
    expect(sheens()).toHaveLength(0);
    stop = () => {};
  });
});
