import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { BackgroundScene } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { PowderDrift } from ".";
import { createPowderDrift } from "./powder-drift.engine";
import { powderDriftPresets } from "./presets";
import type { PowderDriftLook } from "./styles";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

const defaults: PowderDriftLook = {
  style: "powder",
  count: 420,
  size: 2,
  sizeVariety: 0.6,
  glow: 0.1,
  twinkle: 0.15,
  depth: 0.5,
  links: false,
  linkDistance: 90,
  color1: "foreground",
  color2: "foreground",
  color3: "chart-4",
  colorSpread: "random",
  opacity: 0.85,
  motion: "drift",
  speed: 0.35,
  wind: 0,
  sway: 0.3,
  gravity: 1,
  bounce: 0.35,
  ringRadius: 150,
  ringPull: 0.5,
  petals: 8,
  autoMove: false,
  accumulate: false,
  pointer: "repel",
  pointerStrength: 0.8,
  pointerRadius: 130,
  clickBurst: true,
  intro: "sprinkle",
};

type Speck = { x: number; y: number; vx: number; vy: number; r: number };
type Moment = { specks: Speck[]; bursts: unknown[]; pile: unknown[] };

/** A painter at work in an 800 × 400 box. */
function drift(
  look: Partial<PowderDriftLook> = {},
  around: Partial<BackgroundScene<PowderDriftLook>> = {},
) {
  const painter = createPowderDrift(document.createElement("canvas"));
  if (!painter) throw new Error("no painter");
  const black: [number, number, number] = [0, 0, 0];
  const scene: BackgroundScene<PowderDriftLook> = {
    settings: { ...defaults, ...look },
    palette: {
      ground: [255, 255, 255],
      text: black,
      muted: black,
      dark: false,
      colors: [black, black, black],
    },
    width: 800,
    height: 400,
    ratio: 1,
    rtl: false,
    still: false,
    coarse: false,
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    quiet: {
      props: { quietZone: "soft", quietPadding: 16, quietFeather: 80, quietShape: "ellipse" },
      rects: [],
    },
    ...around,
  };
  painter.prepare?.(scene);
  return { painter, scene, moment: () => painter.save() as Moment };
}

describe("US-MOT-27 PowderDrift", () => {
  it("is a decorative canvas behind its content", async () => {
    const { container } = render(
      <PowderDrift data-testid="drift">
        <h2>Made by hand</h2>
      </PowderDrift>,
    );
    const layer = screen.getByTestId("drift").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect((await axe(container)).violations).toEqual([]);
  });

  it("draws 420 specks, half on a touch screen, and never more than 1,500", () => {
    expect(drift().moment().specks).toHaveLength(420);
    expect(drift({}, { coarse: true }).moment().specks).toHaveLength(210);
    expect(drift({ count: 9000 }).moment().specks).toHaveLength(1500);
  });

  it("draws with the foreground and chart-4 by default", () => {
    expect(drift().painter.colors(defaults)).toEqual([
      "var(--foreground)",
      "var(--foreground)",
      "var(--chart-4, var(--accent))",
    ]);
  });

  it("moves the specks away from the pointer", () => {
    const { painter, scene, moment } = drift();
    const inReach = () =>
      moment().specks.filter((speck) => Math.hypot(speck.x - 400, speck.y - 200) < 60).length;
    const before = inReach();
    Object.assign(scene.pointer, { x: 400, y: 200, inside: true });
    painter.advance(3, scene);
    expect(before).toBeGreaterThan(3);
    expect(inReach()).toBeLessThan(before / 2);
  });

  it("falls, rises, and gathers along the bottom edge", () => {
    const fall = drift({ motion: "fall", accumulate: true });
    const middle = (specks: Speck[]) => specks.reduce((sum, { vy }) => sum + vy, 0) / specks.length;
    fall.painter.advance(2, fall.scene);
    expect(middle(fall.moment().specks)).toBeGreaterThan(0);
    fall.painter.advance(10, fall.scene);
    expect(fall.moment().pile.length).toBeGreaterThan(0);
    const rise = drift({ motion: "rise" });
    rise.painter.advance(2, rise.scene);
    expect(middle(rise.moment().specks)).toBeLessThan(0);
  });

  it("gathers Rangoli ring into eight lobes", () => {
    const { moment } = drift(powderDriftPresets["rangoli-ring"], { still: true });
    const reaches = Array.from({ length: 80 }, () => [0, 0]);
    for (const { x, y } of moment().specks) {
      const angle = (Math.atan2(y - 200, x - 400) + Math.PI * 2) % (Math.PI * 2);
      const bin = reaches[Math.floor((angle / (Math.PI * 2)) * 80)] as [number, number];
      bin[0] += Math.hypot(x - 400, y - 200);
      bin[1]++;
    }
    const ring = reaches.map(([sum = 0, count = 0]) => sum / Math.max(1, count));
    // How strongly the ring's edge repeats, at each number of lobes.
    const lobes = (n: number) =>
      Math.abs(
        ring.reduce((sum, reach, i) => sum + reach * Math.cos((n * (i + 0.5) * Math.PI) / 40), 0),
      );
    const strongest = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].sort((a, b) => lobes(b) - lobes(a))[0];
    expect(strongest).toBe(8);
  });

  it("settles about 250 beads in the bowl, and a shake throws them up", () => {
    const { painter, scene, moment } = drift(powderDriftPresets["bead-bowl"]);
    const { specks } = moment();
    expect(specks).toHaveLength(250);
    const high = (all: Speck[]) => Math.min(...all.map(({ y }) => y));
    expect(high(specks)).toBeGreaterThan(200);
    expect(specks.every(({ x, y, r }) => x >= r - 1 && x <= 801 - r && y <= 400)).toBe(true);
    painter.act?.("shake", scene);
    painter.advance(0.2, scene);
    expect(high(moment().specks)).toBeLessThan(high(specks) - 40);
  });

  it("draws the same moment twice, and goes on from a moment it is given", () => {
    const [one, two] = [drift(), drift()];
    one.painter.advance(2.5, one.scene);
    two.painter.advance(2.5, two.scene);
    expect(one.moment()).toEqual(two.moment());
    const wide = drift({}, { width: 1600, height: 800 });
    wide.painter.restore(one.painter.save(), wide.scene);
    expect(wide.moment().specks[0]?.x).toBeCloseTo((one.moment().specks[0]?.x ?? 0) * 2);
  });

  it("sends a burst out from a click, at most once every 0.9 s", () => {
    const { painter, scene, moment } = drift();
    painter.press?.(100, 100, scene);
    painter.press?.(100, 100, scene);
    expect(moment().bursts).toHaveLength(54);
    painter.advance(1, scene);
    painter.press?.(100, 100, scene);
    expect(moment().bursts).toHaveLength(108);
  });

  it("shakes the bowl with its button, or with Space while the bowl has focus", async () => {
    const getAnimationFrame = vi.spyOn(window, "requestAnimationFrame");
    const user = userEvent.setup();
    const { container } = render(<PowderDrift preset="bead-bowl" data-testid="drift" />);
    const root = screen.getByTestId("drift");
    act(() => observeScreen.show(root));
    await waitFor(() => expect(getAnimationFrame).toHaveBeenCalled());
    const bowl = screen.getByRole("group", { name: "Bead bowl" });
    await user.tab();
    expect(bowl).toHaveFocus();
    const pressed = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    act(() => void bowl.dispatchEvent(pressed));
    // Taken by the bowl, so the page doesn't scroll.
    expect(pressed.defaultPrevented).toBe(true);
    await user.tab();
    expect(screen.getByRole("button", { name: "Shake" })).toHaveFocus();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("holds a still frame with reduced motion, without the Shake button", () => {
    systemReduces(true);
    render(<PowderDrift preset="bead-bowl" data-testid="drift" />);
    expect(screen.getByTestId("drift")).toHaveAttribute("data-still");
    expect(screen.queryByRole("button", { name: "Shake" })).toBeNull();
  });
});
