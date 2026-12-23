import { act, render, waitFor } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { observeScreen } from "../../test/effects";
import { type Drawing, type Stage, useStage } from "./stage";

const renderers = vi.hoisted(
  () => [] as { renders: number; freed: number; ratio: number; canvas: HTMLCanvasElement }[],
);
vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  WebGLRenderer: class {
    log;
    constructor({ canvas }: { canvas: HTMLCanvasElement }) {
      this.log = { renders: 0, freed: 0, ratio: 0, canvas };
      renderers.push(this.log);
    }
    setClearColor() {}
    setSize() {}
    setPixelRatio(ratio: number) {
      this.log.ratio = ratio;
    }
    async compileAsync() {}
    render() {
      this.log.renders++;
    }
    dispose() {
      this.log.freed++;
    }
  },
}));

const lose = vi.fn();
let hasWebGl = true;
/** The frames asked for and not drawn yet. */
let frames: FrameRequestCallback[] = [];
const next = () =>
  act(async () => {
    const now = frames;
    frames = [];
    for (const frame of now) frame(performance.now());
  });

beforeEach(() => {
  hasWebGl = true;
  frames = [];
  renderers.length = 0;
  lose.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "webgl2" && hasWebGl
      ? { getExtension: () => ({ loseContext: lose }) }
      : null) as never);
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});
afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

describe("US-MOT-44 the shared stage of the 3D scenes", () => {
  const drawing = { update: vi.fn(), resize: vi.fn(), release: vi.fn() };
  let moves = true;
  const load = vi.fn(async () => (stage: Stage<undefined>): Drawing<{ size: number }> => {
    stages.push(stage);
    return { ...drawing, frame: () => moves };
  });
  const stages: Stage<undefined>[] = [];
  beforeEach(() => {
    moves = true;
    stages.length = 0;
    load.mockClear();
    for (const one of Object.values(drawing)) one.mockClear();
  });

  function Item({ on = true, size = 1 }: { on?: boolean; size?: number }) {
    const host = useRef<HTMLDivElement | null>(null);
    const { layer, state } = useStage(host, load, { settings: { size }, shared: undefined, on });
    return (
      <div ref={host} data-testid="host" data-state={state}>
        <div ref={layer} />
      </div>
    );
  }
  const show = async (element: Element) => {
    await act(async () => observeScreen.show(element));
    await waitFor(() => expect(frames.length).toBeGreaterThan(0));
    await next();
  };

  it("fetches nothing until the scene comes near the view, then draws it", async () => {
    const { getByTestId } = render(<Item />);
    const host = getByTestId("host");
    expect(load).not.toHaveBeenCalled();
    await show(host);
    expect(load).toHaveBeenCalledOnce();
    expect(host).toHaveAttribute("data-state", "ready");
    expect(host.querySelectorAll("canvas")).toHaveLength(1);
  });

  it("draws while something moves and rests with it, until it is woken", async () => {
    const { getByTestId } = render(<Item />);
    await show(getByTestId("host"));
    expect(frames).toHaveLength(1);
    moves = false;
    await next();
    expect(frames).toHaveLength(0);
    stages[0]?.wake();
    stages[0]?.wake();
    expect(frames).toHaveLength(1);
  });

  it("draws no frame off screen or in a hidden tab, and goes on when it is back", async () => {
    const { getByTestId } = render(<Item />);
    const host = getByTestId("host");
    await show(host);
    await act(async () => observeScreen.hide(host));
    expect(frames).toHaveLength(0);
    stages[0]?.wake();
    expect(frames).toHaveLength(0);
    await act(async () => observeScreen.show(host));
    expect(frames).toHaveLength(1);
    await act(async () => observeScreen.hideTab());
    expect(frames).toHaveLength(0);
    await act(async () => observeScreen.showTab());
    expect(frames).toHaveLength(1);
  });

  it("draws at most 2 canvas pixels for each CSS pixel", async () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const { getByTestId } = render(<Item />);
    await show(getByTestId("host"));
    expect(stages[0]?.ratio).toBe(2);
  });

  it("tells the scene about a changed setting and a changed theme", async () => {
    const { getByTestId, rerender } = render(<Item />);
    await show(getByTestId("host"));
    drawing.update.mockClear();
    rerender(<Item size={2} />);
    expect(drawing.update).toHaveBeenLastCalledWith({ size: 2 });
    drawing.update.mockClear();
    document.documentElement.classList.toggle("dark");
    await waitFor(() => expect(drawing.update).toHaveBeenCalled());
    document.documentElement.classList.toggle("dark");
  });

  it("says so when there is no WebGL2, and fetches nothing", async () => {
    hasWebGl = false;
    const { getByTestId } = render(<Item />);
    const host = getByTestId("host");
    await act(async () => observeScreen.show(host));
    await waitFor(() => expect(host).toHaveAttribute("data-state", "failed"));
    expect(load).not.toHaveBeenCalled();
    expect(host.querySelector("canvas")).toBeNull();
  });

  it("says when its context is lost, and draws again once the browser gives it back", async () => {
    const { getByTestId } = render(<Item />);
    const host = getByTestId("host");
    await show(host);
    const canvas = renderers[0]?.canvas as HTMLCanvasElement;
    const lost = new Event("webglcontextlost", { cancelable: true });
    await act(async () => canvas.dispatchEvent(lost));
    expect(lost.defaultPrevented).toBe(true);
    expect(host).toHaveAttribute("data-state", "failed");
    expect(frames).toHaveLength(0);
    await act(async () => canvas.dispatchEvent(new Event("webglcontextrestored")));
    await waitFor(() => expect(frames.length).toBeGreaterThan(0));
    await next();
    expect(host).toHaveAttribute("data-state", "ready");
    expect(renderers).toHaveLength(2);
    expect(renderers[0]?.freed).toBe(1);
  });

  it("frees all it made when it goes, also when React mounts it twice", async () => {
    const { getByTestId, unmount } = render(
      <StrictMode>
        <Item />
      </StrictMode>,
    );
    await show(getByTestId("host"));
    expect(getByTestId("host").querySelectorAll("canvas")).toHaveLength(1);
    unmount();
    expect(frames).toHaveLength(0);
    expect(renderers.every(({ freed }) => freed === 1)).toBe(true);
    expect(drawing.release).toHaveBeenCalledTimes(renderers.length);
    expect(lose.mock.calls.length).toBeGreaterThanOrEqual(renderers.length);
  });

  it("fetches and keeps nothing while it is off, as under reduced motion", async () => {
    const { getByTestId, rerender } = render(<Item on={false} />);
    const host = getByTestId("host");
    await act(async () => observeScreen.show(host));
    expect(load).not.toHaveBeenCalled();
    rerender(<Item />);
    await waitFor(() => expect(frames.length).toBeGreaterThan(0));
    await next();
    rerender(<Item on={false} />);
    expect(host.querySelector("canvas")).toBeNull();
    expect(renderers.at(-1)?.freed).toBe(1);
  });
});
