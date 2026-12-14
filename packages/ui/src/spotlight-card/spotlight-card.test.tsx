import { MotionConfig } from "@kolamui/motion";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { SpotlightCard } from ".";

afterEach(() => observeScreen.reset());

function Card() {
  return (
    <SpotlightCard data-testid="card">
      <p>Themes that follow you</p>
      <a href="#themes">Browse themes</a>
    </SpotlightCard>
  );
}

const card = () => screen.getByTestId("card");
const glow = () => [card().style.getPropertyValue("--k-x"), card().style.getPropertyValue("--k-y")];

/** Moves a pointer to (x, y) inside the card, which sits at the page's top left. */
function move(x: number, y: number, pointerType = "mouse") {
  card().getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 }) as DOMRect;
  fireEvent.pointerMove(card(), { clientX: x, clientY: y, pointerType });
}

describe("US-MOT-09 SpotlightCard", () => {
  it("is a card whose glow is decorative", async () => {
    const { container } = render(<Card />);
    expect(card().className).toContain(
      "before:[background-image:radial-gradient(circle_at_var(--k-x,50%)_var(--k-y,50%),",
    );
    expect(card().className).toContain("before:pointer-events-none");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("moves the glow to the pointer", () => {
    render(<Card />);
    move(40, 60);
    expect(glow()).toEqual(["40px", "60px"]);
  });

  it("keeps the glow centred on touch screens", () => {
    render(<Card />);
    move(40, 60, "touch");
    expect(glow()).toEqual(["", ""]);
  });

  it("shows the glow centred while focus is inside, the keyboard's way to see it", () => {
    render(<Card />);
    move(40, 60);
    fireEvent.focus(screen.getByRole("link", { name: "Browse themes" }));
    expect(glow()).toEqual(["", ""]);
    expect(card().className).toContain("focus-within:before:opacity-100");
  });

  it("glows in the accent at 0.2, reaching 60% of the card, by default", () => {
    render(<Card />);
    expect(card().style.getPropertyValue("--k-glow")).toBe(
      "color-mix(in oklab, var(--accent) 20%, transparent)",
    );
    expect(card().style.getPropertyValue("--k-glow-size")).toBe("60%");
    expect(card().className).toContain("var(--k-glow),transparent_var(--k-glow-size)");
  });

  it("takes a glow size, an intensity and a theme colour", () => {
    render(<SpotlightCard data-testid="card" glowSize={80} intensity={0.3} glow="chart-3" />);
    expect(card().style.getPropertyValue("--k-glow")).toBe(
      "color-mix(in oklab, var(--chart-3) 30%, transparent)",
    );
    expect(card().style.getPropertyValue("--k-glow-size")).toBe("80%");
  });

  it("keeps the intensity to 0.1 to 0.35 and the size to 30 to 90, so text stays readable", () => {
    render(<SpotlightCard data-testid="card" glowSize={150} intensity={0.9} />);
    expect(card().style.getPropertyValue("--k-glow")).toContain("var(--accent) 35%");
    expect(card().style.getPropertyValue("--k-glow-size")).toBe("90%");
  });

  it("stops following the pointer with reduced motion, from the system or MotionConfig", () => {
    systemReduces(true);
    const { unmount } = render(<Card />);
    move(40, 60);
    expect(glow()).toEqual(["", ""]);
    expect(card()).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    render(
      <MotionConfig reducedMotion="always">
        <Card />
      </MotionConfig>,
    );
    move(40, 60);
    expect(glow()).toEqual(["", ""]);
  });
});
