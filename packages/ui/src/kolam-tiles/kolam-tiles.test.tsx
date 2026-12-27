import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";
import { KolamTiles } from ".";
import { controls } from "./controls";
import { createKolamTiles } from "./kolam-tiles.engine";
import { kolamTilesPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-56 KolamTiles", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <KolamTiles data-testid="box">
        <h2>Floors with a pattern of their own</h2>
      </KolamTiles>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(
      screen.getByRole("heading", { name: "Floors with a pattern of their own" }),
    ).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<KolamTiles data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<KolamTiles data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 6 presets, the first of them its defaults", () => {
    expect(Object.keys(kolamTilesPresets)).toEqual([
      "courtyard",
      "temple-corridor",
      "monsoon",
      "festival-floor",
      "printed-floor",
      "night-courtyard",
    ]);
    expect(Object.values(kolamTilesPresets)[0]).toEqual({});
  });

  const at = (look = {}, around = {}) => painterAt(createKolamTiles, controls, look, around);
  type Saved = {
    tiles: { kind?: string; shown: boolean; motif: number; turn: number }[];
    waves: unknown[];
  };
  const saved = (made: ReturnType<typeof at>) => made.painter.save() as Saved;
  const moving = (made: ReturnType<typeof at>) =>
    saved(made).tiles.filter((tile) => tile.kind).length;

  it("lays 76 px tiles over the box and draws them in along a diagonal", () => {
    const made = at();
    // 800 x 400 at a pitch of 82, rounded up to an odd count each way.
    expect(saved(made).tiles).toHaveLength(11 * 5);
    expect(saved(made).tiles.some((tile) => tile.shown)).toBe(false);
    made.play(1);
    expect(saved(made).tiles[0]?.shown).toBe(true);
    expect(saved(made).tiles.at(-1)?.shown).toBe(false);
    made.play(8);
    expect(saved(made).tiles.every((tile) => tile.shown)).toBe(true);
  });

  it.each(["diagonal", "sweep", "ripple", "spiral", "scatter"])(
    "sends a %s wave after the hold",
    (wave) => {
      const made = at({ wave, drawIn: false, hold: 1 });
      expect(moving(made)).toBe(0);
      made.play(2);
      expect(moving(made)).toBeGreaterThan(0);
      expect(moving(made)).toBeLessThan(55);
    },
  );

  it("takes the second colour at the wave's front", () => {
    const made = at({ drawIn: false, hold: 0, motif: "lotus" });
    made.play(1.2);
    const fronts = made.draw("stroke").map((call) => call.stroke);
    expect(new Set(fronts).size).toBeGreaterThan(1);
    const alternate = at({ drawIn: false, hold: 0, motif: "lotus", colorUse: "alternate" });
    alternate.play(1.2);
    expect(new Set(alternate.draw("stroke").map((call) => call.stroke)).size).toBe(2);
  });

  it("turns a tile a quarter, or gives it another kolam, when asked", () => {
    const turned = at({ drawIn: false, hold: 0, redraw: "turn", rotation: "none" });
    turned.play(12);
    expect(saved(turned).tiles.some((tile) => tile.turn > 0)).toBe(true);
    const changed = at({ drawIn: false, hold: 0, redraw: "change", motif: "lotus" });
    changed.play(6);
    expect(saved(changed).tiles.some((tile) => tile.motif > 0)).toBe(true);
  });

  it("redraws the tiles under the pointer, and a click ripples out from it once a second at most", () => {
    const pointer = { x: 400, y: 200, vx: 0, vy: 0, inside: true };
    const made = at({ drawIn: false, hold: 20 }, { pointer });
    made.play(0.1);
    expect(moving(made)).toBeGreaterThan(0);
    expect(moving(made)).toBeLessThan(6);
    made.painter.press?.(400, 200, made.scene);
    made.painter.press?.(100, 100, made.scene);
    expect(saved(made).waves).toHaveLength(1);
  });

  it("shows the whole finished floor with reduced motion", () => {
    expect(at({}, { still: true }).draw("drawImage").length).toBeGreaterThan(40);
  });

  it("carries a saved moment over to a floor of another size", () => {
    const made = at({ hold: 0 });
    made.play(5);
    const larger = at({ hold: 0 }, { width: 1200 });
    larger.painter.restore(made.painter.save(), larger.scene);
    larger.draw();
    expect(saved(larger).tiles).toHaveLength(15 * 5);
    expect(moving(larger)).toBe(moving(made));
  });
});
