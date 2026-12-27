// The stage every 3D scene stands on. It fetches three.js and the scene's own code when the scene
// first comes near the view, sizes the canvas, follows the theme's colours, draws only while
// something moves and the scene can be seen, and gives the browser everything back when it goes.
import { type RefObject, useEffect, useRef, useState } from "react";
import type {
  BufferGeometry,
  Color,
  Material,
  Object3D,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer,
} from "three";
import { useOnScreen } from "../../system/effect";
import { readQuietColors } from "../../system/quiet-zone";

/** What a scene gets to draw with. */
export interface Stage<Shared = undefined> {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  /** The element the scene belongs to, where the theme is read. */
  host: HTMLElement;
  /** The size in CSS px, and how many canvas pixels each has: 2 at most. */
  readonly width: number;
  readonly height: number;
  readonly ratio: number;
  /** This browser draws without a graphics card: leave out what costs much and shows little. */
  readonly plain: boolean;
  /** What the component and its scene both hold, such as the turn of the view. */
  shared: Shared;
  /** Any CSS colour, `var(--accent)` too, as the theme shows it now. */
  colorOf(css: string): Color;
  /** Asks for a frame. A scene at rest draws nothing until something calls it. */
  wake(): void;
}

/** A scene that can be drawn. */
export interface Drawing<S> {
  /** Called at the start, and when a setting, the theme or the mode changes. */
  update?(settings: S): void;
  /** Called at the start and when the stage changes size. */
  resize?(): void;
  /** Moves the scene on, before it is drawn. Returns true while it has further to go. */
  frame(seconds: number, now: number): boolean;
  /** Lets go of what is not in the scene any more; the stage frees what is. */
  release?(): void;
}

export type CreateDrawing<S, Shared = undefined> = (
  stage: Stage<Shared>,
  settings: S,
) => Drawing<S> | Promise<Drawing<S>>;

/**
 * - `waiting`: it isn't near the view yet, or is being fetched
 * - `ready`: it has drawn its first frame
 * - `failed`: this browser has no WebGL2, or the drawing context is lost; show a still picture
 */
export type StageState = "waiting" | "ready" | "failed";

/** The most canvas pixels for each CSS pixel; more costs much and shows little. */
const mostPixels = 2;

const pixels = () => Math.min(mostPixels, Math.max(1, window.devicePixelRatio || 1));

let plainly: boolean | undefined;
/** Whether this browser works out its pictures on the processor. It is asked once a page. */
const drawsPlainly = (): boolean => {
  if (plainly !== undefined) return plainly;
  const context = document.createElement("canvas").getContext("webgl");
  const told = context?.getExtension("WEBGL_debug_renderer_info");
  const name = told ? context?.getParameter(told.UNMASKED_RENDERER_WEBGL) : "";
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  plainly = /swiftshader|llvmpipe|software|basic render/i.test(String(name));
  return plainly;
};

/** Calls `onChange` when the theme, the mode or the contrast around `host` changes. */
export const watchTheme = (host: HTMLElement, onChange: () => void): (() => void) => {
  let settle = 0;
  const changed = () => {
    onChange();
    // Once more when the page's own colour change has run its course.
    window.clearTimeout(settle);
    settle = window.setTimeout(onChange, 400);
  };
  const theme = new MutationObserver(changed);
  // The host's own style may change with every frame, so it isn't watched.
  theme.observe(host, { attributeFilter: ["class", "data-mode", "data-theme", "data-look"] });
  for (let node = host.parentElement; node; node = node.parentElement) {
    theme.observe(node, {
      attributeFilter: ["class", "style", "data-mode", "data-theme", "data-look"],
    });
  }
  const system =
    typeof matchMedia === "function"
      ? ["(prefers-color-scheme: dark)", "(prefers-contrast: more)"].map((query) =>
          matchMedia(query),
        )
      : [];
  for (const query of system) query.addEventListener("change", changed);
  return () => {
    window.clearTimeout(settle);
    theme.disconnect();
    for (const query of system) query.removeEventListener("change", changed);
  };
};

const isTexture = (value: unknown): value is Texture =>
  typeof value === "object" && value !== null && (value as Partial<Texture>).isTexture === true;

/** Frees the geometry, materials and textures of an object and all it holds. */
export const freeObject = (object: Object3D): void => {
  object.traverse((node) => {
    const { geometry, material, dispose } = node as Partial<{
      geometry: BufferGeometry;
      material: Material | Material[];
      dispose: () => void;
    }>;
    geometry?.dispose();
    for (const one of material ? [material].flat() : []) {
      const held = Object.values((one as Partial<{ uniforms: object }>).uniforms ?? {}).map(
        (uniform) => (uniform as { value: unknown }).value,
      );
      for (const value of [...Object.values(one), ...held].flat()) {
        if (isTexture(value)) value.dispose();
      }
      one.dispose();
    }
    dispose?.call(node);
  });
};

interface Running<S> {
  update(settings: S): void;
  /** Whether it may draw: it is on screen, in a tab that shows. */
  active(on: boolean): void;
  wake(): void;
  stop(): void;
}

/** Fetches what a scene needs and starts it. Nothing where there is no WebGL2. */
const startStage = async <S, Shared>(
  layer: HTMLElement,
  host: HTMLElement,
  load: () => Promise<CreateDrawing<S, Shared>>,
  shared: Shared,
  latest: () => S,
  events: { stopped(): boolean; drawn(): void; lost(): void; restored(): void },
): Promise<Running<S> | undefined> => {
  // A canvas of its own each time: one whose context was given back can't be drawn on again.
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { display: "block", width: "100%", height: "100%" });
  // Smooth edges cost a browser that draws without a graphics card most of its time, so there the
  // scene goes without them.
  const plain = drawsPlainly();
  const context = canvas.getContext("webgl2", { alpha: true, antialias: !plain });
  if (!context) return undefined;
  const giveBack = () => context.getExtension("WEBGL_lose_context")?.loseContext();
  const [create, three] = await Promise.all([load(), import("three")]).catch((problem) => {
    giveBack();
    throw problem;
  });
  if (events.stopped()) {
    giveBack();
    return undefined;
  }
  const { Color: Ink, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } = three;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  const size = { width: 1, height: 1, ratio: 1 };
  let drawing: Drawing<S> | undefined;
  let [on, frame, last, stopped, shown] = [false, 0, 0, false, false];

  const draw = (seconds: number, now: number) => {
    const moves = drawing?.frame(seconds, now) ?? false;
    renderer.render(scene, camera);
    return moves;
  };
  const tick = (now: number) => {
    frame = 0;
    const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (draw(seconds, now)) wake();
    else last = 0;
    if (!shown) events.drawn();
    shown = true;
  };
  const wake = () => {
    if (on && drawing && !frame && !stopped) frame = requestAnimationFrame(tick);
  };
  const measure = () => {
    const { clientWidth, clientHeight } = layer;
    const next = {
      width: Math.max(1, clientWidth),
      height: Math.max(1, clientHeight),
      ratio: pixels(),
    };
    if (next.width === size.width && next.height === size.height && next.ratio === size.ratio) {
      return false;
    }
    Object.assign(size, next);
    renderer.setPixelRatio(size.ratio);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    return true;
  };
  const stage: Stage<Shared> = {
    scene,
    camera,
    renderer,
    host,
    get width() {
      return size.width;
    },
    get height() {
      return size.height;
    },
    get ratio() {
      return size.ratio;
    },
    plain,
    shared,
    colorOf(css) {
      const [r, g, b] = readQuietColors(layer, [css])?.[0] ?? [127, 127, 127];
      return new Ink().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
    },
    wake,
  };

  const lost = (event: Event) => {
    // Without this the browser never gives the context back.
    event.preventDefault();
    cancelAnimationFrame(frame);
    [frame, last, on] = [0, 0, false];
    events.lost();
  };
  const restored = () => events.restored();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  const resized = () => {
    if (!measure()) return;
    drawing?.resize?.();
    // Drawn before the page is painted, so a changed size never flashes an empty canvas.
    if (on && drawing) draw(0, performance.now());
    wake();
  };
  const sizes = new ResizeObserver(resized);
  let unwatch: (() => void) | undefined;
  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    unwatch?.();
    window.removeEventListener("resize", resized);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
    drawing?.release?.();
    freeObject(scene);
    renderer.dispose();
    // The browser keeps only a few contexts, so this one goes back at once.
    giveBack();
    canvas.remove();
  };

  try {
    layer.append(canvas);
    measure();
    const made = await create(stage, latest());
    if (events.stopped()) {
      drawing = made;
      stop();
      return undefined;
    }
    made.update?.(latest());
    made.resize?.();
    // Shaders are made ready beside the page, which can answer in the meantime.
    await renderer.compileAsync(scene, camera);
    drawing = made;
    if (events.stopped()) {
      stop();
      return undefined;
    }
  } catch (problem) {
    stop();
    throw problem;
  }
  sizes.observe(layer);
  // Moving to a screen with other pixels changes no size but this.
  window.addEventListener("resize", resized);
  const update = (settings: S) => {
    drawing?.update?.(settings);
    wake();
  };
  unwatch = watchTheme(host, () => update(latest()));
  return {
    update,
    active(next) {
      on = next;
      if (on) wake();
      else {
        cancelAnimationFrame(frame);
        [frame, last] = [0, 0];
      }
    },
    wake,
    stop,
  };
};

/** True from the first time the element is within half a screen of the view. */
const useNear = (element: RefObject<HTMLElement | null>): boolean => {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (near || !node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNear(true);
      },
      { rootMargin: "50% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [element, near]);
  return near;
};

/**
 * Draws a 3D scene in the element `layer` points at, for `host`. `load` fetches the scene's own
 * code, which gets three.js with `await import("three")`. With `on` false, as under reduced
 * motion, nothing is fetched and nothing stays behind.
 *
 * `settings` are plain values: the scene hears of them when one changes. `shared` is one object
 * for the life of the component, for what changes with every frame.
 */
export function useStage<S extends object, Shared = undefined>(
  host: RefObject<HTMLElement | null>,
  load: () => Promise<CreateDrawing<S, Shared>>,
  { settings, shared, on = true }: { settings: S; shared: Shared; on?: boolean },
): {
  layer: RefObject<HTMLDivElement | null>;
  state: StageState;
  /** It is on screen, in a tab that shows. */
  onScreen: boolean;
  wake(): void;
} {
  const layer = useRef<HTMLDivElement | null>(null);
  const running = useRef<Running<S> | undefined>(undefined);
  const near = useNear(host);
  const onScreen = useOnScreen(host);
  const [state, setState] = useState<StageState>("waiting");
  /** Goes up when a lost context comes back, which starts the scene again. */
  const [round, setRound] = useState(0);
  const latest = useRef({ settings, load, shared, onScreen });
  const key = JSON.stringify(settings);

  useEffect(() => {
    latest.current = { settings, load, shared, onScreen };
  });

  useEffect(() => {
    const [box, sheet] = [host.current, layer.current];
    if (!on || !near || !box || !sheet) return;
    let stopped = false;
    setState("waiting");
    startStage(
      sheet,
      box,
      latest.current.load,
      latest.current.shared,
      () => latest.current.settings,
      {
        stopped: () => stopped,
        drawn: () => setState((was) => (was === "waiting" ? "ready" : was)),
        lost: () => setState("failed"),
        restored: () => setRound((was) => was + 1),
      },
    ).then(
      (made) => {
        if (stopped) return made?.stop();
        if (!made) return setState("failed");
        running.current = made;
        made.active(latest.current.onScreen);
      },
      () => {
        if (!stopped) setState("failed");
      },
    );
    return () => {
      stopped = true;
      running.current?.stop();
      running.current = undefined;
    };
  }, [host, near, on, round]);

  // One key for every setting, so the scene hears of a change once per render that has one.
  useEffect(() => {
    if (key) running.current?.update(latest.current.settings);
  }, [key]);

  useEffect(() => {
    running.current?.active(onScreen);
  }, [onScreen]);

  const wake = useRef(() => running.current?.wake()).current;
  return { layer, state: on ? state : "waiting", onScreen, wake };
}
