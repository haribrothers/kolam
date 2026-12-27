import { MotionConfig } from "@kolamui/motion";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { shaderAt } from "../../test/gl";
import { GlowCard, type GlowCardProps } from ".";
import { controls } from "./controls";
import { createPulli } from "./glow-card.engine";
import { controlsByLight } from "./looks";
import { glowCardHomes, glowCardPresets } from "./presets";
import { type GlowCardDots, type GlowCardLook, glowCardDefaults, pulliWays } from "./styles";

afterEach(() => observeScreen.reset());

function Card() {
  return (
    <GlowCard data-testid="card">
      <p>Themes that follow you</p>
      <a href="#themes">Browse themes</a>
    </GlowCard>
  );
}

const card = () => screen.getByTestId("card");
const glow = () => [card().style.getPropertyValue("--k-x"), card().style.getPropertyValue("--k-y")];

/** Moves a pointer to (x, y) inside the card, which sits at the page's top left. */
function move(x: number, y: number, pointerType = "mouse") {
  card().getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 200 }) as DOMRect;
  fireEvent.pointerMove(card(), { clientX: x, clientY: y, pointerType });
}

describe("US-MOT-09 GlowCard", () => {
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
    render(<GlowCard data-testid="card" glowSize={80} intensity={0.3} glow="chart-3" />);
    expect(card().style.getPropertyValue("--k-glow")).toBe(
      "color-mix(in oklab, var(--chart-3, var(--accent)) 30%, transparent)",
    );
    expect(card().style.getPropertyValue("--k-glow-size")).toBe("80%");
  });

  it("keeps the intensity to 0.1 to 0.35 and the size to 30 to 90, so text stays readable", () => {
    render(<GlowCard data-testid="card" glowSize={150} intensity={0.9} />);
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

const dotted = (props: Partial<GlowCardProps> = {}) => (
  <GlowCard light="pulli" data-testid="card" {...props}>
    <p>Themes that follow you</p>
    <a href="#themes">Browse themes</a>
  </GlowCard>
);
const dots = () => card().querySelector("[data-pulli]");
const enter = (pointerType = "mouse") =>
  fireEvent.pointerEnter(card(), { clientX: 30, clientY: 50, pointerType });
const leave = (pointerType = "mouse") => fireEvent.pointerLeave(card(), { pointerType });

const { glow: lamp, ...look } = glowCardDefaults;
const over = (
  more: Partial<GlowCardDots> = {},
  around: Parameters<typeof shaderAt<GlowCardDots>>[3] = {},
) =>
  shaderAt<GlowCardDots>(
    createPulli,
    controls,
    { ...look, ...pulliWays, light: "pulli", lamp, open: true, at: [0.5, 0.5], ...more },
    around,
  );

describe("US-MOT-72 GlowCard with pulli light", () => {
  beforeEach(() => void stubCanvas());
  afterEach(() => vi.restoreAllMocks());

  it("has no dots until it is used, then a decorative layer that never catches the pointer", async () => {
    const { container } = render(dotted());
    expect(card().querySelector("canvas")).toBeNull();
    enter();
    expect(dots()).toHaveAttribute("data-pulli", "open");
    expect(dots()).toHaveAttribute("aria-hidden", "true");
    expect(dots()).toHaveClass("pointer-events-none", "-z-10");
    expect(dots()?.querySelector("canvas")).not.toBeNull();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("closes when the pointer leaves, and takes the dots away once they have closed", () => {
    vi.useFakeTimers();
    render(dotted());
    enter();
    leave();
    expect(dots()).toHaveAttribute("data-pulli", "closed");
    act(() => void vi.advanceTimersByTime(3_000));
    expect(dots()).toBeNull();
    vi.useRealTimers();
  });

  it("opens on keyboard focus, and stays while focus is inside", () => {
    render(dotted());
    const link = screen.getByRole("link", { name: "Browse themes" });
    act(() => link.focus());
    expect(dots()).toHaveAttribute("data-pulli", "open");
    enter();
    leave();
    expect(dots()).toHaveAttribute("data-pulli", "open");
    act(() => link.blur());
    expect(dots()).toHaveAttribute("data-pulli", "closed");
  });

  it("opens and closes on a tap on a touch screen, and on a click with trigger click", () => {
    const { unmount } = render(dotted());
    enter("touch");
    expect(dots()).toBeNull();
    fireEvent.click(card());
    expect(dots()).toHaveAttribute("data-pulli", "open");
    fireEvent.click(card());
    expect(dots()).toHaveAttribute("data-pulli", "closed");
    unmount();
    render(dotted({ trigger: "click" }));
    enter();
    expect(dots()).toBeNull();
    fireEvent.click(card());
    expect(dots()).toHaveAttribute("data-pulli", "open");
  });

  it("is open from the start with trigger always", () => {
    render(dotted({ trigger: "always" }));
    expect(dots()).toHaveAttribute("data-pulli", "open");
  });

  it("offers presets for each light, and only the controls each uses", () => {
    const all = Object.entries<Partial<GlowCardLook>>(glowCardPresets);
    for (const light of ["soft", "pulli"] as const) {
      const own = all.filter(([, preset]) => (preset.light ?? "soft") === light);
      expect(own.length, light).toBeGreaterThanOrEqual(2);
      expect(own.map(([name]) => name)).toContain(glowCardHomes[light]);
    }
    expect(controls.parse({})).toMatchObject(glowCardDefaults);
    expect(controlsByLight.soft).toEqual(["light", "glowSize", "intensity", "glow"]);
    expect(controlsByLight.pulli).toEqual(Object.keys(controls.shape));
  });

  it("draws a dot every 6 px, and half as many on a touch screen", () => {
    const here = over();
    here.painter.prepare?.(here.scene);
    here.play(0.1);
    expect(here.log.points).toBe(134 * 67);
    const touch = over({}, { coarse: true });
    touch.painter.prepare?.(touch.scene);
    touch.play(0.1);
    expect(touch.log.points).toBeLessThan(here.log.points * 0.55);
  });

  it("opens as a wave from where it is told, and closes the same way", () => {
    const here = over({ at: [0.25, 0.5] });
    const reach = (seconds: number) => here.play(seconds).uFront?.[2] ?? 0;
    const [first, second, whole] = [reach(0.2), reach(0.2), reach(2)];
    expect(here.log.uniforms.uFront?.slice(0, 2)).toEqual([200, 200]);
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(first);
    expect(whole).toBeGreaterThan(600);
    here.scene.settings = { ...here.scene.settings, open: false };
    const closing = reach(0.4);
    expect(closing).toBeLessThan(whole);
    expect(closing).toBeGreaterThan(0);
    expect(reach(1)).toBe(0);
  });

  it("shows at once and holds still with reduced motion", () => {
    const { play } = over({}, { still: true });
    const first = structuredClone(play(0.02));
    expect(first.uFront?.[2]).toBeGreaterThan(400);
    // Nothing twinkles.
    expect(first.uDot?.[3]).toBe(0);
    expect(play(3)).toEqual(first);
  });

  it("shows a still sheet of dots without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    render(dotted({ trigger: "always" }));
    act(() => observeScreen.show(card()));
    await waitFor(() => expect(card().querySelector("[data-fallback]")).not.toBeNull());
    expect(card().querySelector("canvas")).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });
});
