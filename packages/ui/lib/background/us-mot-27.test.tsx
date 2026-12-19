// @vitest-environment jsdom
import { act, render, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubCanvas } from "../../test/canvas";
import { observeScreen } from "../../test/effects";
import {
  type BackgroundPainter,
  type BackgroundScene,
  backgroundMoment,
  type CreatePainter,
  canvasPainter,
  inkOf,
  pixelRatio,
  quietMask,
  scatter,
  smooth,
  useBackground,
} from "./background";

type Settings = { speed: number };

/** A painter that writes down what it is asked to do. */
function recorder() {
  const log = { advanced: 0, draws: 0, prepared: 0, released: 0, acted: [] as string[] };
  let last: BackgroundScene<Settings> | undefined;
  const painter: BackgroundPainter<Settings> = {
    colors: () => ["var(--accent)"],
    prepare: () => void log.prepared++,
    advance: (seconds) => {
      log.advanced += seconds;
    },
    draw: (scene) => {
      log.draws++;
      last = scene;
    },
    act: (name) => void log.acted.push(name),
    save: () => ({ time: log.advanced }),
    restore() {},
    release: () => void log.released++,
  };
  return { log, painter, scene: () => last };
}

const quiet = {
  quietZone: "soft",
  quietPadding: 16,
  quietFeather: 80,
  quietShape: "ellipse",
} as const;

function Box({
  create,
  running = true,
  still = false,
  speed = 1,
}: {
  create: () => Promise<CreatePainter<Settings>>;
  running?: boolean;
  still?: boolean;
  speed?: number;
}) {
  const own = useRef<HTMLDivElement | null>(null);
  const background = useBackground(own, create, { settings: { speed }, quiet, running, still });
  return (
    <div ref={own} data-testid="box">
      <button type="button" onClick={() => background.act("shake")}>
        Shake
      </button>
      {background.failed ? <i data-fallback="" /> : <canvas ref={background.canvas} />}
    </div>
  );
}

let frames: FrameRequestCallback[] = [];
/** Runs the frames asked for, `times` over, 20 ms apart. */
let now = 0;
const play = (times: number) => {
  for (let i = 0; i < times; i++) {
    const due = frames;
    frames = [];
    now += 20;
    for (const frame of due) frame(now);
  }
};

beforeEach(() => {
  stubCanvas();
  now = 1000;
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    frames[id - 1] = () => {};
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  observeScreen.reset();
});

describe("US-MOT-27 what every canvas background shares", () => {
  it("loads the painter only when the background first shows", async () => {
    const { painter, log } = recorder();
    const load = vi.fn(async () => () => painter);
    const { rerender } = render(<Box create={load} running={false} />);
    expect(load).not.toHaveBeenCalled();
    rerender(<Box create={load} />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("moves on by the time between frames, and stops at once when it is not running", async () => {
    const { painter, log } = recorder();
    const load = async () => () => painter;
    const { rerender } = render(<Box create={load} />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    play(6);
    expect(log.advanced).toBeCloseTo(0.1);
    rerender(<Box create={load} running={false} />);
    const { advanced, draws } = log;
    play(5);
    expect(log.advanced).toBe(advanced);
    expect(log.draws).toBe(draws);
  });

  it("measures again when the painter changes how many pixels it draws, and only then", async () => {
    const { painter, log, scene } = recorder();
    let share = 1;
    const asked: number[] = [];
    painter.detail = ({ speed }) => {
      asked.push(speed);
      return share;
    };
    render(<Box create={async () => () => painter} speed={3} />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    play(3);
    expect(asked.every((speed) => speed === 3)).toBe(true);
    const { prepared } = log;
    const full = scene()?.ratio ?? 0;
    play(3);
    expect(log.prepared).toBe(prepared);
    share = 0.5;
    play(3);
    expect(log.prepared).toBe(prepared + 1);
    expect(scene()?.ratio).toBeCloseTo(full / 2);
  });

  it("holds one still frame with reduced motion", async () => {
    const { painter, log, scene } = recorder();
    render(<Box create={async () => () => painter} still />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    play(5);
    expect(log.advanced).toBe(0);
    expect(scene()?.still).toBe(true);
  });

  it("shows the fallback, and logs nothing, when the browser can't draw it or it can't load", async () => {
    const error = vi.spyOn(console, "error");
    for (const load of [
      async () => () => undefined,
      () => Promise.reject(new Error("offline")),
    ] as (() => Promise<CreatePainter<Settings>>)[]) {
      const { container, unmount } = render(<Box create={load} />);
      await waitFor(() => expect(container.querySelector("[data-fallback]")).not.toBeNull());
      unmount();
    }
    expect(error).not.toHaveBeenCalled();
  });

  it("stops the painter and shows the fallback when the context is lost", async () => {
    const { painter, log } = recorder();
    const { container } = render(<Box create={async () => () => painter} />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    act(() => {
      container.querySelector("canvas")?.dispatchEvent(new Event("webglcontextlost"));
    });
    expect(container.querySelector("[data-fallback]")).not.toBeNull();
    expect(log.released).toBe(1);
  });

  it("hands on new settings, gives out the moment it is at and lets a button act", async () => {
    const { painter, log, scene } = recorder();
    const load = async () => () => painter;
    const { getByTestId, getByRole, rerender } = render(<Box create={load} />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    rerender(<Box create={load} speed={2} />);
    expect(scene()?.settings).toEqual({ speed: 2 });
    play(3);
    expect(backgroundMoment(getByTestId("box"))).toEqual({ time: log.advanced });
    getByRole("button").click();
    expect(log.acted).toEqual(["shake"]);
  });

  it("draws at most two pixels for each CSS pixel, and 1.5 on a touch screen", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    expect(pixelRatio()).toBe(2);
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
    expect(pixelRatio()).toBe(1.5);
  });
});

describe("US-MOT-27 a background's first frame", () => {
  it("shows canvases that start together only once all of them are ready", async () => {
    const first = recorder();
    const second = recorder();
    let finish = () => {};
    const slow = new Promise<void>((done) => {
      finish = done;
    });
    const ready = vi.fn(() => slow);
    render(
      <>
        <Box create={async () => () => first.painter} />
        <Box create={async () => () => ({ ...second.painter, ready })} />
      </>,
    );
    await waitFor(() => expect(ready).toHaveBeenCalled());
    const canvases = [...document.querySelectorAll("canvas")];
    expect(canvases.map((canvas) => canvas.style.display)).toEqual(["none", "none"]);
    expect(first.log.draws).toBe(0);
    finish();
    await waitFor(() => expect(first.log.draws * second.log.draws).toBeGreaterThan(0));
    expect(canvases.map((canvas) => canvas.style.display)).toEqual(["", ""]);
  });

  it("draws a still frame without getting ready to move", async () => {
    const { painter, log } = recorder();
    const ready = vi.fn(async () => {});
    render(<Box create={async () => () => ({ ...painter, ready })} still />);
    await waitFor(() => expect(log.draws).toBeGreaterThan(0));
    expect(ready).not.toHaveBeenCalled();
  });

  it("measures again when a font arrives, if it writes", async () => {
    const fonts = new EventTarget();
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    try {
      const writer = recorder();
      const other = recorder();
      const { unmount } = render(
        <>
          <Box create={async () => () => ({ ...writer.painter, writes: true })} still />
          <Box create={async () => () => other.painter} still />
        </>,
      );
      await waitFor(() => expect(writer.log.draws * other.log.draws).toBeGreaterThan(0));
      play(1);
      const before = { writer: writer.log.prepared, other: other.log.prepared };
      fonts.dispatchEvent(new Event("loadingdone"));
      play(1);
      expect(writer.log.prepared).toBe(before.writer + 1);
      expect(other.log.prepared).toBe(before.other);
      unmount();
      fonts.dispatchEvent(new Event("loadingdone"));
      play(1);
      expect(writer.log.prepared).toBe(before.writer + 1);
    } finally {
      Reflect.deleteProperty(document, "fonts");
    }
  });
});

describe("US-MOT-46 a lost drawing context", () => {
  it("comes back to life once, then stays on the fallback", async () => {
    stubCanvas();
    const { painter, log } = recorder();
    render(<Box create={async () => () => painter} />);
    const lose = async () => {
      await waitFor(() => expect(document.querySelector("canvas")).not.toBeNull());
      const canvas = document.querySelector("canvas") as HTMLCanvasElement;
      await waitFor(() =>
        expect(backgroundMoment(canvas.closest("[data-testid=box]") as Element)).toBeDefined(),
      );
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
      expect(document.querySelector("canvas")).toBeNull();
      return canvas;
    };
    const first = await lose();
    act(() => void first.dispatchEvent(new Event("webglcontextrestored")));
    const second = await lose();
    expect(second).not.toBe(first);
    act(() => void second.dispatchEvent(new Event("webglcontextrestored")));
    act(() => void first.dispatchEvent(new Event("webglcontextrestored")));
    expect(document.querySelector("canvas")).toBeNull();
    expect(log.released).toBe(2);
  });
});

describe("US-MOT-46 a painter whose moment is its time", () => {
  const made = () => {
    stubCanvas();
    const times: number[] = [];
    const painter = canvasPainter<Settings>(document.createElement("canvas"), {
      start: () => ({ time: 0 }),
      rest: 7,
      colors: () => ["var(--accent)"],
      paint: (_pen, _scene, time) => void times.push(time),
    });
    if (!painter) throw new Error("no painter");
    return { painter, times };
  };
  const scene = { settings: { speed: 1 }, still: false, ratio: 1 } as BackgroundScene<Settings>;

  it("draws at its time, and at rest for the still frame", () => {
    const { painter, times } = made();
    painter.advance(0.5, scene);
    painter.draw(scene);
    painter.draw({ ...scene, still: true });
    expect(times).toEqual([0.5, 7]);
  });

  it("carries on from a copy of a saved moment", () => {
    const [one, two] = [made(), made()];
    one.painter.advance(3, scene);
    const moment = one.painter.save();
    two.painter.restore(moment, scene);
    two.painter.advance(1, scene);
    two.painter.draw(scene);
    expect(two.times).toEqual([4]);
    expect(moment).toEqual({ time: 3 });
  });

  it("gives colours, scatters and eases the same way every time", () => {
    expect(inkOf([255, 0, 128], 0.5)).toBe("#ff008080");
    expect(scatter(3, 1)).toBe(scatter(3, 1));
    expect(scatter(3, 1)).not.toBe(scatter(4, 1));
    expect([smooth(-1), smooth(0.5), smooth(2)]).toEqual([0, 0.5, 1]);
  });
});

describe("US-MOT-49 the quiet zone as a mask", () => {
  const rect = { left: 100, top: 50, right: 300, bottom: 150 };

  it("keeps the same strength everywhere inside and eases back across the feather", () => {
    const mask = quietMask([rect], { ...quiet, quietShape: "box" }, 0.25);
    expect(mask["mask-composite"].split(", ").slice(0, 3)).toEqual(["add", "subtract", "add"]);
    expect(mask["mask-image"]).toContain("color-mix(in srgb, black 25.00%, transparent)");
    // The corner is three times the padding, and the fade runs the feather's 80 px past it.
    expect(mask["mask-image"]).toContain("radial-gradient(circle 128px at 100% 100%");
    expect(mask["mask-size"]).toContain("128px 128px");
    expect(mask["mask-repeat"]).not.toContain("no-repeat, repeat");
  });

  it("gives each rectangle its own tiles", () => {
    const tiles = (count: number) =>
      quietMask(Array(count).fill(rect), quiet, 0.3)["mask-position"].split(", ").length;
    expect(tiles(2) - 2).toBe(2 * (tiles(1) - 2));
  });
});
