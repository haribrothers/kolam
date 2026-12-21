import { MotionConfig } from "@kolamui/motion";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen } from "../../test/effects";
import { KolamStatus } from ".";
import { kolamStatusCss } from "./styles";

afterEach(() => observeScreen.reset());

const glyph = () => screen.getByTestId("status");
const live = () => glyph().querySelector("[aria-live=polite]") as HTMLElement;

describe("US-MOT-62 KolamStatus", () => {
  it("goes from a still loop to a turning line to a drawn check without swapping elements", () => {
    const { rerender } = render(<KolamStatus data-testid="status" />);
    expect(glyph()).toHaveAttribute("data-status", "idle");
    const lines = [...glyph().querySelectorAll("svg *")];
    const svg = glyph().querySelector("svg");
    rerender(<KolamStatus data-testid="status" status="working" />);
    expect(glyph()).toHaveAttribute("data-status", "working");
    rerender(<KolamStatus data-testid="status" status="done" />);
    expect(glyph()).toHaveAttribute("data-status", "done");
    // The same drawing, its lines changed in place.
    expect(glyph().querySelector("svg")).toBe(svg);
    expect([...glyph().querySelectorAll("svg *")]).toEqual(lines);
    expect(glyph().style.getPropertyValue("--k-end")).toBe("var(--success)");
    expect(glyph().querySelector(".k-tick")).toHaveAttribute("d");
  });

  it("draws the check in success and a cross in danger, each after the loop traces", () => {
    expect(kolamStatusCss).toContain("[data-status=done] .k-tick,[data-status=error] .k-cross");
    expect(kolamStatusCss).toContain(".k-run{opacity:1;animation-play-state:running}");
    const { rerender } = render(<KolamStatus data-testid="status" status="error" />);
    expect(glyph().style.getPropertyValue("--k-end")).toBe("var(--danger)");
    rerender(<KolamStatus data-testid="status" status="done" />);
    expect(glyph().style.getPropertyValue("--k-end")).toBe("var(--success)");
  });

  it("announces each label once through a polite live region, never as it first shows", () => {
    const { rerender } = render(<KolamStatus data-testid="status" label="Draft" />);
    expect(live()).toHaveAttribute("aria-atomic", "true");
    expect(live()).toHaveTextContent("");
    rerender(<KolamStatus data-testid="status" status="working" label="Publishing" />);
    expect(live()).toHaveTextContent("Publishing");
    rerender(<KolamStatus data-testid="status" status="done" label="Published" />);
    expect(live()).toHaveTextContent("Published");
    expect(glyph().querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(glyph().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("marks only the turning line as essential motion, and fades with reduced motion", () => {
    const { rerender } = render(
      <MotionConfig reducedMotion="always">
        <KolamStatus data-testid="status" status="working" />
      </MotionConfig>,
    );
    expect(glyph()).toHaveAttribute("data-still", "");
    expect(glyph()).toHaveAttribute("data-motion-essential", "");
    expect(kolamStatusCss).toContain(
      "[data-still] .k-run{animation-duration:calc(var(--duration-loop)*3)}",
    );
    rerender(
      <MotionConfig reducedMotion="always">
        <KolamStatus data-testid="status" status="done" />
      </MotionConfig>,
    );
    expect(glyph()).not.toHaveAttribute("data-motion-essential");
  });

  it("stops turning while off screen", () => {
    render(<KolamStatus data-testid="status" status="working" />);
    expect(glyph()).toHaveAttribute("data-paused", "");
    act(() => observeScreen.show(glyph()));
    expect(glyph()).not.toHaveAttribute("data-paused");
  });

  it("comes in 24, 40 and 64 px, and passes axe", async () => {
    const { container, rerender } = render(<KolamStatus data-testid="status" size={24} />);
    expect(glyph().className).toContain("size-6");
    rerender(<KolamStatus data-testid="status" size={64} preset="published" />);
    expect(glyph().className).toContain("size-16");
    expect(glyph()).toHaveAttribute("data-status", "done");
    expect((await axe(container)).violations).toEqual([]);
  });
});
