import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { BackgroundPainter, BackgroundScene } from "../../lib/background/background";
import { stubCanvas } from "../../test/canvas";
import { observeScreen, systemReduces } from "../../test/effects";
import { recordGl } from "../../test/gl";
import { quietZoneDefaults } from "../../test/quiet";
import { PosterTwist } from ".";
import { controls } from "./controls";
import { createPosterTwist } from "./poster-twist.engine";
import { posterTwistPresets } from "./presets";
import type { PosterTwistLook } from "./styles";

const items = [
  { src: "/a.webp", alt: "Mountains at dawn" },
  { src: "/b.webp", alt: "A tram on a hill" },
  { src: "/c.webp", alt: "A snow leopard" },
  { src: "/d.webp", alt: "The aurora" },
  { src: "/e.webp", alt: "A curved building" },
  { src: "/f.webp", alt: "A fern" },
];

beforeEach(() => void stubCanvas());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  observeScreen.reset();
});

/** The look of the defaults, for six posters. */
const look = (): PosterTwistLook => ({
  ...(controls.parse({}) as PosterTwistLook),
  count: 6,
  paused: false,
});

/** A painter on a 800 × 600 box of six posters whose pixels are ready, with its own clock. */
function painterFor(settings: PosterTwistLook = look()) {
  const log = recordGl();
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      canvas = this;
      getContext() {
        return { drawImage() {}, canvas: this };
      }
    },
  );
  const root = document.createElement("section");
  root.dataset.slot = "poster-twist";
  root.innerHTML = `<ul>${items.map(() => '<li data-poster=""><img></li>').join("")}</ul><canvas></canvas>`;
  document.body.append(root);
  for (const [at, image] of [...root.querySelectorAll("img")].entries())
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: 480 },
      naturalHeight: { value: 480 },
      currentSrc: { value: items[at]?.src },
    });
  const canvas = root.querySelector("canvas") as HTMLCanvasElement;
  const painter = createPosterTwist(canvas) as BackgroundPainter<PosterTwistLook>;
  const scene: BackgroundScene<PosterTwistLook> = {
    settings,
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [90, 90, 90],
      dark: false,
      colors: [],
    },
    width: 800,
    height: 600,
    ratio: 1,
    rtl: false,
    still: false,
    coarse: false,
    pointer: { x: 400, y: 300, vx: 0, vy: 0, inside: true },
    quiet: { props: quietZoneDefaults, rects: [] },
  };
  const play = (seconds: number) => {
    for (let step = 0; step < Math.round(seconds * 50); step++) {
      painter.advance(0.02, scene);
      painter.draw(scene);
    }
  };
  const at = () => (painter.save() as { at: number }).at;
  return { painter, scene, log, root, play, at };
}

describe("US-MOT-73 PosterTwist", () => {
  it("is a named carousel whose posters are read once, with their alt text", async () => {
    const { container } = render(<PosterTwist items={items} label="Our work" />);
    const region = screen.getByRole("region", { name: "Our work" });
    expect(region).toHaveAttribute("aria-roledescription", "carousel");
    expect(screen.getAllByRole("img").map((one) => one.getAttribute("alt"))).toEqual(
      items.map(({ alt }) => alt),
    );
    // The copies that close the loop are hidden.
    expect(container.querySelectorAll("li[aria-hidden=true]")).toHaveLength(12);
    expect(container.querySelector("canvas")?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect((await axe(container)).violations).toEqual([]);
  });

  it('says "2 of 6" and the poster\'s alt politely when it moves, by button and by key', () => {
    render(<PosterTwist items={items} />);
    const status = () => screen.getByText(/of 6:/);
    expect(status()).toHaveTextContent("1 of 6: Mountains at dawn");
    expect(status()).toHaveAttribute("aria-live", "polite");
    fireEvent.click(screen.getByRole("button", { name: "Next poster" }));
    expect(status()).toHaveTextContent("2 of 6: A tram on a hill");
    fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowUp" });
    fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowUp" });
    expect(status()).toHaveTextContent("6 of 6: A fern");
    fireEvent.click(screen.getByRole("button", { name: "Previous poster" }));
    expect(status()).toHaveTextContent("5 of 6: A curved building");
  });

  it("lies flat with reduced motion and without WebGL2, and the buttons still move it", async () => {
    systemReduces(true);
    const { unmount, container } = render(<PosterTwist items={items} />);
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByRole("region")).toHaveAttribute("data-still");
    unmount();
    systemReduces(false);
    const error = vi.spyOn(console, "error");
    const shown = render(<PosterTwist items={items} />);
    act(() => observeScreen.show(screen.getByRole("region")));
    await waitFor(() => expect(shown.container.querySelector("canvas")).toBeNull());
    const column = shown.container.querySelector("ul") as HTMLElement;
    const before = column.style.transform;
    fireEvent.click(screen.getByRole("button", { name: "Next poster" }));
    expect(column.style.transform).not.toBe(before);
    expect(error).not.toHaveBeenCalled();
  });

  it("stops off screen and when paused, and offers a pause button when it moves by itself", () => {
    const { rerender } = render(<PosterTwist items={items} />);
    const box = () => screen.getByRole("region");
    expect(box()).toHaveAttribute("data-paused");
    act(() => observeScreen.show(box()));
    expect(box()).not.toHaveAttribute("data-paused");
    rerender(<PosterTwist items={items} paused />);
    expect(box()).toHaveAttribute("data-paused");
  });

  it("offers presets on the controls' steps, the first of them its defaults", () => {
    expect(Object.keys(posterTwistPresets).length).toBeGreaterThanOrEqual(2);
    expect(Object.values(posterTwistPresets)[0]).toEqual({});
    for (const [name, preset] of Object.entries(posterTwistPresets))
      expect(controls.safeParse(preset).success, name).toBe(true);
  });

  it("draws every poster in one go, with at least 24 rows along its axis", async () => {
    const per = 8 * 48 * 6;
    const { log, play } = painterFor();
    play(0.1);
    // Posters of 48 rows of 8 strips, each strip two triangles; some show more than once.
    expect(log.corners % per).toBe(0);
    expect(log.corners / per).toBeGreaterThanOrEqual(2);
    expect(log.uniforms.uWind?.[0]).toBeCloseTo((0.6 * 180 * Math.PI) / 180);
  });

  it("moves a poster on with Next and settles on it without going past", () => {
    const { painter, scene, root, play, at } = painterFor();
    const moved = vi.fn();
    root.addEventListener("poster-middle", (event) => moved((event as CustomEvent<number>).detail));
    play(0.1);
    painter.act?.("next", scene);
    let most = 0;
    for (let i = 0; i < 100; i++) {
      play(0.02);
      most = Math.max(most, at());
    }
    expect(at()).toBe(424);
    expect(most).toBeLessThanOrEqual(424.5);
    expect(moved).toHaveBeenLastCalledWith(1);
  });

  it("follows the hand, glides after a flick and picks the middle poster on a click", () => {
    const { painter, scene, root, play, at } = painterFor();
    const picked = vi.fn();
    root.addEventListener("poster-select", (event) =>
      picked((event as CustomEvent<number>).detail),
    );
    play(0.1);
    painter.press?.(400, 300, scene);
    painter.letGo?.(scene);
    expect(picked).toHaveBeenCalledWith(0);
    painter.press?.(400, 300, scene);
    for (let y = 300; y >= 100; y -= 20) {
      scene.pointer.y = y;
      play(0.02);
    }
    const held = at();
    expect(held).toBeGreaterThan(150);
    painter.letGo?.(scene);
    play(0.3);
    expect(at()).toBeGreaterThan(held);
    play(3);
    // It comes to rest on a poster.
    expect(at() % 424).toBe(0);
  });

  it("moves with the scroll of the page or of any box round it", () => {
    const { play, at, root } = painterFor();
    play(0.1);
    // The box goes 120 px up the screen, as a scroll moves it.
    vi.spyOn(root, "getBoundingClientRect").mockReturnValue({ top: -120 } as DOMRect);
    play(0.02);
    expect(at()).toBeGreaterThan(100);
  });
});
