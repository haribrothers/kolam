import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { DawnRays, type DawnRaysProps } from ".";
import { dawnRaysPresets } from "./presets";

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

/** The still version, which this browser without WebGL2 shows once the light is in view. */
async function still(props: DawnRaysProps) {
  const { unmount } = render(
    <DawnRays data-testid="rays" {...props}>
      <h2 data-quiet="">Good morning</h2>
    </DawnRays>,
  );
  const rays = screen.getByTestId("rays");
  act(() => observeScreen.show(rays));
  await waitFor(() => expect(rays.querySelector("[data-fallback]")).not.toBeNull());
  const layers = [...rays.querySelectorAll<HTMLElement>("[data-fallback] > div")];
  const images = layers.map((layer) => layer.style.backgroundImage);
  return { rays, images, unmount };
}

describe("US-MOT-27 DawnRays", () => {
  it("is a decorative layer behind its content that never catches the pointer", async () => {
    const { container } = render(
      <DawnRays data-testid="rays">
        <h2>Good morning</h2>
      </DawnRays>,
    );
    const layer = screen.getByTestId("rays").querySelector("[aria-hidden=true]");
    expect(layer?.querySelector("canvas")).not.toBeNull();
    expect(layer).toHaveClass("pointer-events-none", "-z-10");
    expect(screen.getByRole("heading", { name: "Good morning" })).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("fans nine rays 64° down from the top in the accent colour by default", async () => {
    const { images } = await still({});
    const rays = images.join().match(/var\(--accent\) [\d.]+%, transparent\) [\d.]+deg/g) ?? [];
    expect(rays.length / 7).toBe(9);
    // 32° either side of straight down, which is 180° in a conic gradient.
    expect(images[0]).toContain("from 148deg at calc(50% + 0cqh) -42cqh");
  });

  it.each(["top", "corner", "side", "horizon", "pillar"] as const)(
    "comes from another place with origin %s",
    async (origin) => {
      const { images, unmount } = await still({ origin });
      const first = images[0];
      unmount();
      const top = await still({ origin: "top" });
      if (origin === "top") expect(first).toBe(top.images[0]);
      else expect(first).not.toBe(top.images[0]);
    },
  );

  it("mixes three colours with colors={3}, each a token or a colour of your own", async () => {
    const { images } = await still({ colors: 3, color2: "#c2410c" });
    const all = images.join();
    for (const color of ["var(--accent)", "#c2410c", "var(--chart-2, var(--accent))"])
      expect(all).toContain(color);
  });

  it("gives Festival stage three colours and a click pulse", () => {
    expect(dawnRaysPresets["festival-stage"]).toMatchObject({ colors: 3, clickPulse: true });
    expect(Object.keys(dawnRaysPresets)).toEqual([
      "doorway",
      "window",
      "temple-lamp",
      "temple-tank",
      "courtyard-noon",
      "festival-stage",
      "dusk",
      "bangle-furnace",
      "sunlit-granary",
      "spice-market",
    ]);
  });

  it("shows the still CSS version without WebGL2, and logs nothing", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    const { rays } = await still({});
    expect(rays.querySelector("canvas")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("marks itself still with reduced motion, and paused off screen or in a hidden tab", () => {
    systemReduces(true);
    render(<DawnRays data-testid="rays" />);
    const rays = screen.getByTestId("rays");
    expect(rays).toHaveAttribute("data-still");
    expect(rays).toHaveAttribute("data-paused");
    act(() => observeScreen.show(rays));
    expect(rays).not.toHaveAttribute("data-paused");
    act(() => observeScreen.hideTab());
    expect(rays).toHaveAttribute("data-paused");
  });
});
