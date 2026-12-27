import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { endScene, loseContext, run, showScene, startScene, waitsToDraw } from "../../test/scene";
import { ParticleMorph, type ParticleMorphProps } from ".";
import { type Arrival, type CloudSettings, createCloud } from "./particle-morph-cloud.engine";
import type { Subject } from "./particle-morph-picture.engine";
import { gridPlaces, type Mask, type Places, samplePlaces } from "./particle-morph-sample.engine";
import { particleMorphPresets } from "./presets";

vi.mock("three", async (original) => (await import("../../test/scene")).flatThree(original));

/** What was asked for, in place of reading pictures, which needs a real canvas. */
const asked = vi.hoisted(() => ({ subjects: [] as unknown[], counts: [] as number[] }));
vi.mock("./particle-morph-picture.engine", async (original) => ({
  ...(await original<typeof import("./particle-morph-picture.engine")>()),
  placesFor: async (subject: unknown, count: number) => {
    asked.subjects.push(subject);
    asked.counts.push(count);
    const wide = JSON.stringify(subject).length % 7;
    return Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 2 ? 0 : (i % 200) - wide));
  },
}));
const lastSubject = () => asked.subjects.at(-1) as Subject;
/** The drawing they were last asked to make, as markup. */
const lastShape = () =>
  decodeURIComponent(lastSubject().shape).replace(' xmlns="http://www.w3.org/2000/svg"', "");
/** The clouds the scene made. */
const clouds = vi.hoisted(() => [] as unknown[]);
vi.mock("./particle-morph-cloud.engine", async (original) => {
  const real = await original<typeof import("./particle-morph-cloud.engine")>();
  return {
    ...real,
    createCloud: (...given: Parameters<typeof real.createCloud>) => {
      const cloud = real.createCloud(...given);
      const aims: Arrival[] = [];
      const bursts: number[][] = [];
      const { aim, burst } = cloud;
      const watched = Object.assign(cloud, {
        aims,
        bursts,
        aim(...how: Parameters<typeof aim>) {
          aims.push(how[1]);
          aim(...how);
        },
        burst(...how: Parameters<typeof burst>) {
          bursts.push(how);
          burst(...how);
        },
      });
      clouds.push(watched);
      return watched;
    },
  };
});
const cloud = () => clouds.at(-1) as { aims: Arrival[]; bursts: number[][] };

beforeEach(() => {
  startScene();
  clouds.length = asked.subjects.length = asked.counts.length = 0;
});
afterEach(endScene);

const mark = '<svg viewBox="0 0 10 10"><path d="M0 0h10v10H0z"/></svg>';
const show = (props: Partial<ParticleMorphProps> = {}) => {
  const { container, ...rest } = render(<ParticleMorph label="Our mark" {...props} />);
  return { root: container.firstElementChild as HTMLElement, container, ...rest };
};
const stage = () => screen.getByRole("img");

describe("US-MOT-45 ParticleMorph", () => {
  it("waits for the view, then gathers into the shape it is given", async () => {
    const { root } = show({ shape: mark });
    expect(asked.subjects).toEqual([]);
    await showScene(root);
    await run(0.1);
    expect(lastShape()).toContain(mark);
    expect(cloud().aims).toEqual(["gather"]);
  });

  it("takes an svg element as its shape", async () => {
    const { root } = show({
      shape: (
        <svg viewBox="0 0 10 10">
          <title>Mark</title>
          <circle r="5" cx="5" cy="5" />
        </svg>
      ),
    });
    await showScene(root);
    expect(lastShape()).toContain("<circle");
    // It is only read from: the picture is announced once, by its label.
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("gathers into a short word, which is its own label", async () => {
    const { root } = show({ source: "text", text: "Pongal", label: undefined });
    await showScene(root);
    expect(screen.getByRole("img", { name: "Pongal" })).toBeVisible();
    expect(lastSubject().text).toBe("Pongal");
  });

  it("streams to the next shape when active changes, with the button and by itself", async () => {
    const shapes = [mark, mark.replace("10 10", "20 20"), mark.replace("10 10", "30 30")];
    const onActiveChange = vi.fn();
    const { root, rerender } = show({ shapes, active: 0, onActiveChange });
    await showScene(root);
    await run(0.1);
    rerender(<ParticleMorph label="Our mark" shapes={shapes} active={2} />);
    await run(0.2);
    expect(lastShape()).toContain(shapes[2]);
    expect(cloud().aims).toEqual(["gather", "morph"]);

    rerender(<ParticleMorph label="Our mark" shapes={shapes} onActiveChange={onActiveChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Next shape" }));
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    expect(root).toHaveAttribute("data-active", "1");
  });

  it("steps by itself with autoplay, and not while it is paused or out of sight", async () => {
    const { root } = show({ autoplay: 1 });
    await showScene(root);
    await run(0.1);
    await vi.waitFor(() => expect(root).toHaveAttribute("data-active", "1"), { timeout: 3000 });
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    const now = root.getAttribute("data-active");
    const every = vi.spyOn(window, "setInterval");
    observeScreen.hideTab();
    observeScreen.showTab();
    await run(0.1);
    expect(every.mock.calls.filter(([, wait]) => wait === 1000)).toEqual([]);
    expect(root).toHaveAttribute("data-active", String(now));
  });

  it("plays its entrance again with the button, once the shape has faded", async () => {
    const { root } = show({ intro: "swirl" });
    await showScene(root);
    await run(3);
    await userEvent.click(screen.getByRole("button", { name: "Play again" }));
    await run(1);
    expect(cloud().aims).toEqual(["swirl", "swirl"]);
  });

  it("bursts from the point of a click, and from the middle with Enter", async () => {
    const { root } = show();
    await showScene(root);
    await run(3);
    vi.spyOn(stage(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 600, 480));
    const at = { pointerId: 1, button: 0, clientX: 400, clientY: 200 };
    fireEvent.pointerDown(stage(), at);
    fireEvent.pointerUp(stage(), at);
    expect(cloud().bursts.at(-1)?.slice(0, 2)).toEqual([100, -40]);
    // A finger that has moved was scrolling.
    fireEvent.pointerDown(stage(), at);
    fireEvent.pointerUp(stage(), { ...at, clientY: 260 });
    expect(cloud().bursts).toHaveLength(1);
    await userEvent.tab();
    expect(stage()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(cloud().bursts.at(-1)?.slice(0, 2)).toEqual([0, 0]);
  });

  it("halves its particles where the pointer is a finger", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { root } = show();
    await showScene(root);
    expect(asked.counts.at(-1)).toBe(2000);
  });

  it("shows the finished shape in still dots with reduced motion, no WebGL2 or a lost context", async () => {
    systemReduces(true);
    const reduced = show();
    await vi.waitFor(() => expect(reduced.root.querySelectorAll("canvas")).toHaveLength(1));
    expect(reduced.root).toHaveAttribute("data-still");
    expect(waitsToDraw()).toBe(false);
    expect(screen.queryByRole("button", { name: "Play again" })).toBeNull();
    // Another shape can still be looked at; it is simply there.
    await userEvent.click(screen.getByRole("button", { name: "Next shape" }));
    expect(reduced.root).toHaveAttribute("data-active", "1");
    reduced.unmount();
    systemReduces(false);

    startScene({ webgl: false });
    const without = show();
    for (const element of [without.root, ...without.root.querySelectorAll("*")])
      observeScreen.show(element);
    await vi.waitFor(() => expect(without.root).toHaveAttribute("data-still"));
    without.unmount();

    startScene();
    const lost = show();
    await showScene(lost.root);
    await loseContext(lost.root);
    expect(lost.root).toHaveAttribute("data-still");
  });

  it("draws nothing off screen or in a hidden tab, and rests when it is paused", async () => {
    const { root } = show();
    await showScene(root);
    await run(3);
    expect(waitsToDraw()).toBe(true);
    observeScreen.hideTab();
    await run(0.1);
    expect(waitsToDraw()).toBe(false);
    observeScreen.showTab();
    await run(0.1);
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    await run(1);
    expect(waitsToDraw()).toBe(false);
  });

  it("changes what is drawn with each preset", async () => {
    const seen = new Set(Object.values(particleMorphPresets).map((look) => JSON.stringify(look)));
    expect(seen.size).toBe(4);
    const { root } = show({ preset: "ember-word" });
    await showScene(root);
    await run(0.1);
    expect(cloud().aims).toEqual(["swirl"]);
    expect(lastSubject().text).toBe("Kolam");
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});

/** A ring in a square of 200 px. */
const ring: Mask = { width: 200, height: 200, alpha: new Uint8Array(40_000) };
for (let y = 0; y < 200; y += 1)
  for (let x = 0; x < 200; x += 1) {
    const far = Math.hypot(x - 99.5, y - 99.5);
    if (far < 90 && far > 50) ring.alpha[y * 200 + x] = 255;
  }
const pairs = (places: Places) =>
  Array.from({ length: places.length / 3 }, (_, i) => [...places.slice(i * 3, i * 3 + 3)]) as [
    number,
    number,
    number,
  ][];

describe("US-MOT-45 the particles' places", () => {
  it("fills a shape evenly to its edge, and nothing outside it", () => {
    const places = pairs(samplePlaces(ring, 1200));
    expect(places).toHaveLength(1200);
    const far = places.map(([x, y]) => Math.hypot(x - 100, y - 100));
    expect(Math.max(...far)).toBeLessThan(91);
    expect(Math.min(...far)).toBeGreaterThan(49);
    // The outline is drawn, so the edge is sharp.
    expect(far.filter((one) => one > 88).length).toBeGreaterThan(80);
    // No two in one place, and no quarter of the ring left thin.
    const nearest = places.map(([x, y], i) =>
      Math.min(...places.map(([ox, oy], j) => (i === j ? 99 : Math.hypot(x - ox, y - oy)))),
    );
    expect(Math.min(...nearest)).toBeGreaterThan(1.4);
    const quarter = places.filter(([x, y]) => x < 100 && y < 100).length;
    expect(quarter).toBeGreaterThan(250);
    expect(quarter).toBeLessThan(350);
  });

  it("lays strokes along the edge they are near", () => {
    for (const [x, y, angle] of pairs(samplePlaces(ring, 400))) {
      const round = Math.atan2(y - 100, x - 100) + Math.PI / 2;
      expect(Math.abs(Math.cos(angle - round))).toBeGreaterThan(0.8);
    }
  });

  it("sets a word's dots `density` apart, and further where there are too few", () => {
    const close = pairs(gridPlaces(ring, 4, 5000));
    expect((close[1]?.[0] ?? 0) - (close[0]?.[0] ?? 0)).toBe(4);
    expect(pairs(gridPlaces(ring, 8, 5000)).length).toBeLessThan(close.length / 3);
    expect(pairs(gridPlaces(ring, 4, 300)).length).toBeLessThanOrEqual(300);
  });
});

describe("US-MOT-45 the particles' movement", () => {
  const settings: CloudSettings = {
    duration: 1.4,
    stagger: 0.5,
    repelRadius: 96,
    repel: 50,
    drift: 0.6,
    depth: 0.4,
    blend: "motion",
    spring: [80, 9],
  };
  const spots = samplePlaces(ring, 600).map((value, i) => (i % 3 === 2 ? value : value - 100));
  const box = [600, 480] as const;
  const made = (how: Arrival, changed: Partial<CloudSettings> = {}) => {
    const cloud = createCloud(600, () => ({ ...settings, ...changed }));
    cloud.aim(spots, how, box);
    return cloud;
  };
  type Moving = ReturnType<typeof made>;
  const go = (cloud: Moving, seconds: number, pointer?: { x: number; y: number }) => {
    let moving = false;
    for (let t = 0; t < seconds; t += 1 / 60) moving = cloud.step(1 / 60, pointer);
    return moving;
  };
  /** How far the particles are from the ring they make, at most. */
  const outside = (cloud: Moving) =>
    Math.max(
      ...pairs(cloud.place).map(([x, y]) => {
        const far = Math.hypot(x, y);
        return Math.max(0, far - 91, 49 - far);
      }),
    );

  it.each(["gather", "powder", "swirl", "sweep", "morph"] as const)(
    "%s ends in the shape after its duration and stagger",
    (how) => {
      const cloud = made(how);
      go(cloud, 0.3);
      if (how !== "sweep") expect(outside(cloud)).toBeGreaterThan(20);
      expect(go(cloud, 2.6)).toBe(false);
      expect(outside(cloud)).toBeLessThan(1);
      expect(pairs(cloud.look).every(([, , shown]) => shown === 1)).toBe(true);
    },
  );

  it("is there at once with no entrance", () => {
    const cloud = made("none");
    go(cloud, 0.02);
    expect(outside(cloud)).toBeLessThan(1);
  });

  it("sweeps in behind a line that crosses the stage", () => {
    const cloud = made("sweep");
    go(cloud, 0.95);
    const line = ((cloud.line ?? 0) - 0.5) * box[0];
    const look = pairs(cloud.look);
    pairs(cloud.place).forEach(([x], i) => {
      if (x > line + 60) expect(look[i]?.[2]).toBeLessThan(0.05);
      if (x < line - 200) expect(look[i]?.[2]).toBe(1);
    });
    go(cloud, 2);
    expect(cloud.line).toBeUndefined();
  });

  it("drifts by less than 1 px at rest", () => {
    const cloud = made("none");
    const from = pairs(made("none", { drift: 0 }).place);
    const still = made("none", { drift: 0 });
    go(still, 0.02);
    const home = pairs(still.place);
    expect(from).toHaveLength(600);
    for (let t = 0; t < 12; t += 1) {
      go(cloud, 0.5);
      pairs(cloud.place).forEach(([x, y], i) => {
        expect(Math.hypot(x - (home[i]?.[0] ?? 0), y - (home[i]?.[1] ?? 0))).toBeLessThan(0.7);
      });
    }
  });

  it("parts around the pointer in the highlight colour, and springs back", () => {
    const cloud = made("none", { drift: 0 });
    go(cloud, 0.1);
    const home = pairs(cloud.place);
    const pointer = { x: 70, y: 0 };
    go(cloud, 2, pointer);
    const look = pairs(cloud.look);
    pairs(cloud.place).forEach(([x, y], i) => {
      const [hx = 0, hy = 0] = home[i] ?? [];
      const was = Math.hypot(hx - pointer.x, hy - pointer.y);
      const now = Math.hypot(x - pointer.x, y - pointer.y);
      if (was < 90) expect(now).toBeGreaterThan(was);
      if (was < 50) expect(look[i]?.[1]).toBeGreaterThan(0.9);
      if (was > 97) expect(now).toBeCloseTo(was, 1);
    });
    expect(go(cloud, 4)).toBe(false);
    expect(outside(cloud)).toBeLessThan(1);
  });

  it("bursts outward from a click, harder with more burst, and comes back", () => {
    const flung = (power: number) => {
      const cloud = made("none", { drift: 0 });
      go(cloud, 0.1);
      cloud.burst(0, 0, power);
      go(cloud, 0.12);
      const far = outside(cloud);
      go(cloud, 4);
      expect(outside(cloud)).toBeLessThan(1);
      return far;
    };
    expect(flung(1)).toBeGreaterThan(10);
    expect(flung(2)).toBeGreaterThan(flung(1) * 1.4);
    expect(flung(0)).toBeLessThan(1);
  });

  it("shows both colours at rest: one in six, or from side to side", () => {
    const cloud = made("none");
    go(cloud, 0.1);
    const lit = pairs(cloud.look).filter(([, mixed]) => mixed === 1).length;
    expect(lit).toBeGreaterThan(70);
    expect(lit).toBeLessThan(130);
    const across = made("none", { blend: "across" });
    go(across, 0.1);
    const places = pairs(across.place);
    const mixed = pairs(across.look).map(([, share], i) => [places[i]?.[0] ?? 0, share] as const);
    const mean = (list: typeof mixed) =>
      list.reduce((sum, [, share]) => sum + share, 0) / list.length;
    expect(mean(mixed.filter(([x]) => x > 40))).toBeGreaterThan(
      mean(mixed.filter(([x]) => x < -40)) + 0.3,
    );
  });

  it("goes on from where it is when the shape changes midway", () => {
    const cloud = made("gather");
    go(cloud, 0.7);
    const before = pairs(cloud.place);
    cloud.aim(
      spots.map((value, i) => (i % 3 === 0 ? value * 0.5 : value)),
      "morph",
      box,
    );
    cloud.step(1 / 60, undefined);
    pairs(cloud.place).forEach(([x, y], i) => {
      expect(Math.hypot(x - (before[i]?.[0] ?? 0), y - (before[i]?.[1] ?? 0))).toBeLessThan(4);
    });
  });
});
