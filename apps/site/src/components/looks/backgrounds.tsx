"use client";

import type { LooksPhoto } from "@internal/ui/demo/looks-screen";
import { type CSSProperties, type RefObject, useEffect, useRef, useState } from "react";
import { fragmentShaders, type ShaderKind, vertexShader } from "./shaders";

/** The photos the showcase uses, from the site's own sample images. */
export const showcasePhotos = {
  aurora: {
    src: "/samples/images/aurora.webp",
    alt: "A cabin under the aurora",
    label: "Aurora · dark",
    hint: "dark",
  },
  room: {
    src: "/samples/images/room.webp",
    alt: "A living room with a sofa",
    label: "Room · light",
    hint: "light",
  },
  tram: {
    src: "/samples/images/tram.webp",
    alt: "A tram on a hill street",
    label: "Tram · busy",
    hint: "busy",
  },
} as const satisfies Record<string, LooksPhoto>;
export type PhotoId = keyof typeof showcasePhotos;

/** The backgrounds the stage and every Compare tile can sit on, in the picker's order. */
export const backgrounds = [
  { id: "look", label: "Look", name: "Look ground" },
  { id: "aurora", label: "Aurora", name: "Aurora photo" },
  { id: "room", label: "Room", name: "Room photo" },
  { id: "tram", label: "Tram", name: "Tram photo" },
  { id: "dots", label: "Dot grid", name: "Dot grid" },
  { id: "grain", label: "Grain", name: "Grain" },
  { id: "molten", label: "Molten", name: "Molten" },
  { id: "waves", label: "Waves", name: "Satin waves" },
  { id: "blinds", label: "Blinds", name: "Blinds" },
  { id: "blobs", label: "Blobs", name: "Drifting blobs" },
] as const;
export type BackgroundId = (typeof backgrounds)[number]["id"];

/** The backgrounds that move. */
export const animatedBackgrounds: readonly BackgroundId[] = ["molten", "waves", "blinds", "blobs"];

/** The look's own ground: the look's backdrop token, or the page colour. */
const lookGround = "var(--look-backdrop, var(--background))";

const noise = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .45 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
);

/** The still backgrounds as CSS, read inside the stage so theme and mode tokens apply. */
function stillBackground(id: BackgroundId, small: boolean): string {
  if (id in showcasePhotos) {
    return `var(--background) url(${showcasePhotos[id as PhotoId].src}) center / cover no-repeat`;
  }
  if (id === "dots") {
    // The pulli of a kolam: a fine grid of dots, with every fourth one larger and in the accent.
    const [big, fine] = small
      ? ["4px 4px / 24px 24px", "0 0 / 8px 8px"]
      : ["12px 12px / 96px 96px", "0 0 / 24px 24px"];
    return [
      `radial-gradient(circle, color-mix(in oklab, var(--accent) 65%, transparent) 1.7px, transparent 2.3px) ${big}`,
      `radial-gradient(circle, color-mix(in oklab, var(--foreground) 18%, transparent) 1.1px, transparent 1.6px) ${fine}`,
      "var(--background)",
    ].join(", ");
  }
  if (id === "grain") {
    return [
      `url("data:image/svg+xml,${noise}")`,
      "radial-gradient(at 15% 20%, color-mix(in oklab, var(--chart-1) 75%, transparent) 0, transparent 50%)",
      "radial-gradient(at 85% 15%, color-mix(in oklab, var(--chart-4) 75%, transparent) 0, transparent 50%)",
      "radial-gradient(at 70% 90%, color-mix(in oklab, var(--chart-2) 75%, transparent) 0, transparent 55%)",
      "radial-gradient(at 15% 90%, color-mix(in oklab, var(--chart-5) 70%, transparent) 0, transparent 50%)",
      "color-mix(in oklab, var(--accent) 10%, var(--background))",
    ].join(", ");
  }
  return lookGround;
}

/** Still pictures of the animated backgrounds, for the picker's thumbnails. */
const thumbnails: Partial<Record<BackgroundId, string>> = {
  molten:
    "radial-gradient(closest-side at 30% 40%, #ffdca0, #ff7828 40%, transparent 75%), radial-gradient(closest-side at 72% 66%, #fff4d2, #e65014 40%, transparent 80%), #0b0604",
  waves:
    "repeating-radial-gradient(ellipse 60% 120% at 50% 110%, transparent 0 5px, rgb(224 80 42 / 0.3) 7px, rgb(255 255 255 / 0.7) 8px, transparent 10px 13px), linear-gradient(180deg, #f6efe9, #f0d9cf 45%, #d9c7e8)",
  blinds:
    "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.3) 0, rgb(255 255 255 / 0.04) 4px, rgb(0 0 0 / 0.25) 8px), linear-gradient(115deg, #ff7a45, #d6409f 45%, #5b4bdb)",
  blobs:
    "radial-gradient(closest-side at 20% 15%, var(--chart-1), transparent), radial-gradient(closest-side at 85% 85%, var(--chart-2), transparent), radial-gradient(closest-side at 55% 50%, color-mix(in oklab, var(--chart-3) 60%, transparent), transparent), var(--background)",
};

/** A thumbnail of a background for the picker, drawn still. */
export function BackgroundThumbnail({ id }: { id: BackgroundId }) {
  return (
    <span
      aria-hidden="true"
      className="block size-full"
      style={{ background: thumbnails[id] ?? stillBackground(id, true) }}
    />
  );
}

/** True while the element is on screen and the tab is showing. */
function useOnScreen(ref: RefObject<HTMLElement | null>): boolean {
  const [inView, setInView] = useState(true);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) setInView(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  useEffect(() => {
    const update = () => setShown(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return inView && shown;
}

/** True when the person asks for less motion. */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** The pointer over an element, 0 to 1 across it with y up, eased towards where it is. */
function trackPointer(element: HTMLElement) {
  const target = { x: 0.5, y: 0.5 };
  const current = { x: 0.5, y: 0.5 };
  const move = (event: PointerEvent) => {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    target.x = Math.min(Math.max((event.clientX - box.left) / box.width, -0.2), 1.2);
    target.y = Math.min(Math.max(1 - (event.clientY - box.top) / box.height, -0.2), 1.2);
  };
  window.addEventListener("pointermove", move, { passive: true });
  return {
    step() {
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;
      return current;
    },
    stop: () => window.removeEventListener("pointermove", move),
  };
}

/** The canvas is drawn at this fraction of its CSS size and stretched, to keep the GPU cost low. */
const resolution = 0.5;

/**
 * A WebGL background. It draws a frame per display frame while it is on screen and the tab is
 * showing; with reduced motion it draws one still frame. `onFail` runs when WebGL is missing or
 * the shader doesn't build, so the caller can show the look's ground instead.
 */
function ShaderBackground({
  kind,
  dark,
  onFail,
}: {
  kind: ShaderKind;
  dark: boolean;
  onFail: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useOnScreen(canvas);
  const reduced = useReducedMotion();
  // Time carries across pauses, so the scene picks up where it stopped.
  const clock = useRef(4);
  const darkness = useRef(dark ? 1 : 0);
  darkness.current = dark ? 1 : 0;
  const drawFrame = useRef<((pointer: { x: number; y: number }) => void) | null>(null);
  const [ready, setReady] = useState(false);

  // The context and program, once per canvas: the parent keys the canvas by scene.
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = element.getContext("webgl", {
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      onFail();
      return;
    }
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vertex = compile(gl.VERTEX_SHADER, vertexShader);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentShaders[kind]);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) {
      onFail();
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      onFail();
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      pointer: gl.getUniformLocation(program, "u_pointer"),
      dark: gl.getUniformLocation(program, "u_dark"),
    };
    drawFrame.current = (pointer) => {
      const width = Math.max(1, Math.round(element.clientWidth * resolution));
      const height = Math.max(1, Math.round(element.clientHeight * resolution));
      if (element.width !== width || element.height !== height) {
        element.width = width;
        element.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.uniform2f(uniform.res, width, height);
      gl.uniform1f(uniform.dark, darkness.current);
      gl.uniform1f(uniform.time, clock.current);
      gl.uniform2f(uniform.pointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      onFail();
    };
    element.addEventListener("webglcontextlost", lost);
    setReady(true);
    return () => {
      drawFrame.current = null;
      setReady(false);
      element.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [kind, onFail]);

  // Drawing: a frame per display frame while it shows; one still frame with reduced motion or
  // off screen, then nothing until that changes.
  useEffect(() => {
    const draw = drawFrame.current;
    if (!ready || !draw || !canvas.current) return;
    void dark;
    if (reduced || !running) {
      draw({ x: 0.5, y: 0.55 });
      return;
    }
    const pointer = trackPointer(canvas.current);
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current += Math.min(now - last, 100) / 1000;
      last = now;
      draw(pointer.step());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      pointer.stop();
    };
  }, [ready, running, reduced, dark]);

  return (
    <canvas
      ref={canvas}
      data-background-canvas={kind}
      data-running={running && !reduced ? "" : undefined}
      className="absolute inset-0 size-full"
    />
  );
}

const blobsCss = `
@keyframes looks-blob-drift {
  to { transform: translate(30%, 25%) scale(1.15); }
}
[data-looks-blobs] > span {
  position: absolute;
  aspect-ratio: 1;
  border-radius: 9999px;
  filter: blur(60px);
  animation: looks-blob-drift 18s ease-in-out infinite alternate;
}
[data-looks-blobs][data-paused] > span {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  [data-looks-blobs] > span {
    animation: none;
  }
}
`;

/** Drifting blobs in CSS: three soft colours that drift and lean towards the pointer. */
function BlobsBackground() {
  const box = useRef<HTMLDivElement>(null);
  const running = useOnScreen(box);
  const reduced = useReducedMotion();
  useEffect(() => {
    const element = box.current;
    if (!element || !running || reduced) return;
    const pointer = trackPointer(element);
    let frame = 0;
    const tick = () => {
      const { x, y } = pointer.step();
      element.style.setProperty("--blob-x", `${((x - 0.5) * 12).toFixed(2)}%`);
      element.style.setProperty("--blob-y", `${((0.5 - y) * 12).toFixed(2)}%`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      pointer.stop();
    };
  }, [running, reduced]);
  const spot = (style: CSSProperties) => <span style={style} />;
  return (
    <div ref={box} aria-hidden="true" className="absolute inset-0 overflow-hidden bg-background">
      <style href="looks-blobs" precedence="looks">
        {blobsCss}
      </style>
      <div className="absolute inset-0 translate-x-(--blob-x,0) translate-y-(--blob-y,0)">
        <div
          data-looks-blobs=""
          data-paused={running ? undefined : ""}
          className="absolute inset-0"
        >
          {spot({
            width: "55%",
            left: "-10%",
            top: "-15%",
            background: "var(--chart-1)",
            opacity: 0.6,
          })}
          {spot({
            width: "55%",
            right: "-10%",
            bottom: "-20%",
            background: "var(--chart-2)",
            opacity: 0.6,
            animationDuration: "22s",
            animationDirection: "alternate-reverse",
          })}
          {spot({
            width: "40%",
            left: "40%",
            top: "30%",
            background: "var(--chart-3)",
            opacity: 0.45,
            animationDuration: "26s",
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * One background behind the stage or a Compare tile. It must sit inside the element that holds
 * the look and mode, so the look's ground and the theme's colours apply.
 */
export function LooksBackground({ id, dark }: { id: BackgroundId; dark: boolean }) {
  const [failed, setFailed] = useState<BackgroundId | null>(null);
  const shader = id === "molten" || id === "waves" || id === "blinds";
  // A stable callback, so a failure doesn't restart the scene.
  const fail = useRef(() => setFailed(id));
  fail.current = () => setFailed(id);
  const [onFail] = useState(() => () => fail.current());

  if (shader && failed !== id) {
    return (
      <div aria-hidden="true" data-background={id} className="absolute inset-0 bg-background">
        <ShaderBackground key={id} kind={id} dark={dark} onFail={onFail} />
      </div>
    );
  }
  if (id === "blobs") {
    return (
      <div aria-hidden="true" data-background={id} className="absolute inset-0">
        <BlobsBackground />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      data-background={shader ? "look" : id}
      data-fallback={shader ? id : undefined}
      className="absolute inset-0"
      style={{ background: stillBackground(shader ? "look" : id, false) }}
    />
  );
}
