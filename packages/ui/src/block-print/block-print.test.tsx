import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { painterAt } from "../../test/painter";

import { BlockPrint } from ".";
import { createBlockPrint } from "./block-print.engine";
import { controls } from "./controls";
import { blockPrintPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-60 BlockPrint", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <BlockPrint data-testid="box">
        <h2>Printed by hand</h2>
      </BlockPrint>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Printed by hand" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<BlockPrint data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<BlockPrint data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 4 presets, the first of them its defaults", () => {
    expect(Object.keys(blockPrintPresets)).toEqual([
      "kalamkari",
      "garden-buta",
      "temple-lotus",
      "indigo-vat",
    ]);
    expect(Object.values(blockPrintPresets)[0]).toEqual({});
  });

  beforeEach(() => window.sessionStorage.clear());

  it("stamps row by row, each with a slight press, and stays printed", () => {
    const { play, draw } = painterAt(createBlockPrint, controls, { once: true });
    const rows = () =>
      new Set(draw("translate").map((call) => Math.round((call.args[1] ?? 0) / 40)));
    play(0.3);
    const [some, few] = [draw("drawImage").length, rows().size];
    play(0.8);
    expect(draw("drawImage").length).toBeGreaterThan(some);
    expect(rows().size).toBeGreaterThan(few);
    // The press: the newest stamp is a little larger than it ends up.
    expect(Math.max(...draw("scale").map((call) => call.args[1] ?? 0))).toBeGreaterThan(1);
    play(20);
    const all = draw("drawImage").length;
    expect(Math.max(...draw("scale").map((call) => call.args[1] ?? 0))).toBeLessThanOrEqual(1);
    play(5);
    expect(draw("drawImage")).toHaveLength(all);
  });

  it("prints each of its three motifs unevenly, the same way every time", () => {
    for (const motif of ["paisley", "buta", "lotus"] as const) {
      const still = { still: true };
      const look = { motif, once: true };
      const first = painterAt(createBlockPrint, controls, look, still).draw();
      const again = painterAt(createBlockPrint, controls, look, still).draw();
      expect(first.length).toBeGreaterThan(20);
      expect(again.map((call) => call.args.slice(1))).toEqual(
        first.map((call) => call.args.slice(1)),
      );
      const turns = first.filter((call) => call.name === "rotate").map((call) => call.args[0]);
      expect(new Set(turns).size).toBeGreaterThan(10);
    }
  });

  it("plays once on a page in a session, and shows it finished on later visits", () => {
    const visit = (once: boolean) => painterAt(createBlockPrint, controls, { once });
    const first = visit(true);
    expect(first.draw("drawImage")).toHaveLength(0);
    first.play(20);
    const finished = first.draw("drawImage").length;
    expect(visit(true).draw("drawImage")).toHaveLength(finished);
    expect(visit(false).draw("drawImage")).toHaveLength(0);
  });

  it("shows the finished print with reduced motion", () => {
    const { play, draw } = painterAt(createBlockPrint, controls, { once: true }, { still: true });
    const count = draw("drawImage").length;
    expect(count).toBeGreaterThan(20);
    play(1);
    expect(draw("drawImage")).toHaveLength(count);
  });
});
