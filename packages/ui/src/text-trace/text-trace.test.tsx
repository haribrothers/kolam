import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { recordAnimations } from "../../test/animations";
import { observeScreen, systemReduces } from "../../test/effects";
import { TextTrace } from ".";

afterEach(() => observeScreen.reset());

const text = () => screen.getByTestId("text");
const letters = () => [...text().querySelectorAll("[data-letter]")];

describe("US-MOT-24 TextTrace", () => {
  it("draws every outline within --duration-trace, then fills the letters", () => {
    const played = recordAnimations();
    render(<TextTrace text="Drawn" data-testid="text" />);
    act(() => observeScreen.show(text()));
    const of = (part: string) => played.filter(({ node }) => node.matches(`[data-part=${part}]`));
    expect(of("pen")).toHaveLength(5);
    const ends = of("pen").map(({ options }) => Number(options.delay) + Number(options.duration));
    expect(Math.max(...ends)).toBe(1200);
    of("ink").forEach(({ frames, options }, at) => {
      expect(frames).toEqual([{ opacity: 0 }, { opacity: 1 }]);
      expect(Number(options.delay)).toBeGreaterThan(Number(of("pen")[at]?.options.delay));
    });
  });

  it("draws in the text's own colour", () => {
    render(<TextTrace text="Drawn" trigger="load" data-testid="text" />);
    expect(text().querySelector("[data-part=line]")).toHaveAttribute("stroke", "currentColor");
  });

  it("dashes the outline and marks its corners with line=dashed", () => {
    const { rerender } = render(<TextTrace text="Drawn" data-testid="text" />);
    const dash = () => text().querySelector("[data-part=line]")?.getAttribute("stroke-dasharray");
    expect(dash()).toBeNull();
    expect(text().querySelector("[data-part=points]")).toBeNull();
    rerender(<TextTrace text="Drawn" line="dashed" data-testid="text" />);
    expect(dash()).toBeTruthy();
    expect(text().querySelectorAll("[data-part=points]")).toHaveLength(5);
  });

  it("opens only the letters near the pointer with trigger=hover, and closes them after", () => {
    const played = recordAnimations();
    render(<TextTrace text="Drawn" trigger="hover" data-testid="text" />);
    act(() => observeScreen.show(text()));
    expect(played).toHaveLength(0);
    letters().forEach((letter, at) => {
      letter.getBoundingClientRect = () => new DOMRect(at * 100, 0, 20, 20);
    });
    const target = text().firstElementChild as Element;
    fireEvent(target, new MouseEvent("pointermove", { bubbles: true, clientX: 110, clientY: 5 }));
    expect(letters().map((letter) => letter.hasAttribute("data-open"))).toEqual([
      false,
      true,
      false,
      false,
      false,
    ]);
    fireEvent.pointerLeave(target);
    expect(text().querySelector("[data-open]")).toBeNull();
  });

  it("is read once as plain text", async () => {
    const { container } = render(<TextTrace as="h2" text="Drawn by hand" />);
    expect(screen.getByRole("heading", { name: "Drawn by hand" })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("shows filled letters and no outline under reduced motion", () => {
    const played = recordAnimations();
    systemReduces(true);
    const { unmount } = render(<TextTrace text="Drawn" fill={false} data-testid="text" />);
    act(() => observeScreen.show(text()));
    expect(text().querySelector("svg")).toBeNull();
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <TextTrace text="Drawn" trigger="load" data-testid="text" />
      </MotionConfig>,
    );
    expect(text().querySelector("svg")).toBeNull();
    expect(played).toHaveLength(0);
  });
});
