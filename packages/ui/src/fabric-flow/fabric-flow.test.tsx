import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";

import { FabricFlow } from ".";
import { fabricFlowPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-46 FabricFlow", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <FabricFlow data-testid="box">
        <h2>Six yards, woven by hand</h2>
      </FabricFlow>,
    );
    const layer = screen.getByTestId("box").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Six yards, woven by hand" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("stops off screen and in a hidden tab, and marks itself still with reduced motion", () => {
    const { unmount } = render(<FabricFlow data-testid="box" />);
    const box = () => screen.getByTestId("box");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(box()).toHaveAttribute("data-paused");
    unmount();
    systemReduces(true);
    render(<FabricFlow data-testid="box" />);
    expect(box()).toHaveAttribute("data-still");
  });

  it("offers 6 presets, the first of them its defaults", () => {
    expect(Object.keys(fabricFlowPresets)).toEqual([
      "silk-sari",
      "zari-satin",
      "handloom-slats",
      "gauze-curtain",
      "ribbon-dance",
      "peacock-shot",
    ]);
    expect(Object.values(fabricFlowPresets)[0]).toEqual({});
  });

  it("shows a still CSS version in the same colours without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    render(<FabricFlow data-testid="box" />);
    const box = screen.getByTestId("box");
    act(() => observeScreen.show(box));
    await waitFor(() => expect(box.querySelector("[data-fallback]")).not.toBeNull());
    expect(box.querySelector("canvas")).toBeNull();
    expect(box.querySelector<HTMLElement>("[data-fallback]")?.style.backgroundImage).toContain(
      "var(--accent)",
    );
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
