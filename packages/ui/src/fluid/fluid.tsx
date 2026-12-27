"use client";

import { type RefObject, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  clamp,
  type QuietProps,
  useBackground,
  useQuietMask,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { fluidHomes, fluidPresets } from "./presets";
import { type FluidLook, type FluidProps, fluidColors, fluidStill, fluidStyles } from "./styles";

/** Each look's drawing, fetched when the look is first shown. */
const fluidEngines = {
  ether: () => import("./fluid-ether.engine").then((engine) => engine.createEther),
  rangoli: () => import("./fluid-rangoli.engine").then((engine) => engine.createRangoli),
  molten: () => import("./fluid-molten.engine").then((engine) => engine.createMolten),
  chrome: () => import("./fluid-chrome.engine").then((engine) => engine.createChrome),
  ferro: () => import("./fluid-ferro.engine").then((engine) => engine.createFerro),
  heat: () => import("./fluid-heat.engine").then((engine) => engine.createHeat),
};

/** The least and the most of each number that isn't a share from 0 to 1. */
const fluidLimits: Readonly<Record<string, readonly [number, number]>> = {
  scale: [0.3, 3],
  detail: [1, 8],
  threadWidth: [0.3, 3],
  angle: [-360, 360],
  offsetX: [-10, 10],
  offsetY: [-10, 10],
  foldX: [0.5, 8],
  foldY: [0.5, 8],
  ribbonWidth: [0.3, 3],
  depth: [0, 2],
  spikeHeight: [0, 2],
  tilt: [-180, 180],
  spacing: [0.3, 3],
  spread: [0.1, 1],
  stretch: [0.3, 3],
  brightness: [0.2, 2],
  speed: [0, 3],
  pointerPull: [0, 2],
  pointerSize: [0.2, 3],
  force: [0, 2],
  magnetism: [0, 2],
  splashSize: [0.2, 3],
  rippleSize: [0.3, 3],
  seed: [1, 999],
};

/** A look with every number within what its drawing can take. */
const withinLimits = (look: FluidLook): FluidLook =>
  Object.fromEntries(
    Object.entries(look).map(([name, value]) => {
      const [least, most] = fluidLimits[name] ?? [0, 1];
      return [name, typeof value === "number" ? clamp(value, least, most) : value];
    }),
  ) as FluidLook;

interface FluidDrawingProps {
  box: RefObject<HTMLDivElement | null>;
  look: FluidLook;
  quiet: QuietProps;
  onScreen: boolean;
  still: boolean;
  paused: boolean;
  act: RefObject<((name: string, at?: { x: number; y: number }) => void) | null>;
}

/** The layer one look draws on. Each look gets a canvas of its own, so none inherits another's. */
function FluidDrawing({ box, look, quiet, onScreen, still, paused, act }: FluidDrawingProps) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = fluidStyles();
  // Paused before it ever ran it shows its still frame; paused later it stays where it is.
  const [ran, setRan] = useState(false);
  if (onScreen && !paused && !ran) setRan(true);
  const background = useBackground(box, fluidEngines[look.look], {
    settings: look,
    quiet,
    running: onScreen && !(paused && ran),
    still: still || (paused && !ran),
  });
  const { failed } = background;
  useImperativeHandle(act, () => background.act);
  // The shader softens its own drawing; the still version needs the mask.
  useQuietMask(box, layer, fluidColors(look), quiet, { on: failed });

  const [drawing, setDrawing] = useState<{
    line: string;
    dots: ArrayLike<number>;
    spacing: number;
    turn: number;
  }>();
  const { seed } = look;
  const powder = failed && look.look === "rangoli";
  useEffect(() => {
    if (powder)
      import("./fluid.engine").then(
        (engine) => setDrawing(engine.rangoliOf(seed, 100, 100)),
        () => {},
      );
  }, [powder, seed]);
  const [line, dots, band] = fluidColors(look);

  return (
    <div ref={layer} aria-hidden="true" className={styles.layer()}>
      {failed ? (
        <div data-fallback="" className={styles.fallback()} style={fluidStill(look)}>
          {powder && drawing ? (
            <svg
              aria-hidden="true"
              viewBox="-60 -60 120 120"
              fill="none"
              strokeLinejoin="round"
              className={styles.drawing()}
            >
              <g transform={`rotate(${drawing.turn})`} style={{ stroke: band }}>
                <path d={drawing.line} strokeWidth={drawing.spacing * 0.5} opacity={0.35} />
                <path
                  d={drawing.line}
                  strokeWidth={drawing.spacing * 0.15}
                  style={{ stroke: line }}
                />
                <path
                  d={Array.from(
                    { length: drawing.dots.length / 2 },
                    (_, i) => `M${drawing.dots[i * 2]} ${drawing.dots[i * 2 + 1]}h0`,
                  ).join("")}
                  strokeLinecap="round"
                  strokeWidth={drawing.spacing * 0.22}
                  style={{ stroke: dots }}
                />
              </g>
            </svg>
          ) : null}
        </div>
      ) : (
        <canvas ref={background.canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A fluid behind its content, drawn with WebGL2 in theme colours. `look` picks one of six:
 * glowing liquid, molten threads, liquid metal, magnetic spikes, waves of heat or a rangoli on
 * water. The pointer moves it and a click splashes it, as `ref.splash(point?)` does from a button.
 * Behind content marked `data-quiet` it is softened, so text there stays readable. It stops off
 * screen and in a hidden tab; with reduced motion it shows one still frame, and without WebGL2 a
 * still CSS version in the same colours.
 */
export function Fluid(props: FluidProps) {
  const asked: Omit<FluidProps, "preset"> = withPreset<FluidProps>(props, fluidPresets);
  // What is left open comes from the preset made for the look.
  const {
    look = "ether",
    quality = "medium",
    area = "section",
    scale = 1,
    detail = 3,
    threadWidth = 1,
    angle = 0,
    offsetX = 0,
    offsetY = 0,
    foldX = 3,
    foldY = 3,
    ribbonWidth = 1,
    depth = 1,
    spikeHeight = 1,
    sharpness = 0.5,
    tilt = 48,
    source = "bottom",
    spacing = 1,
    spread = 0.3,
    stretch = 1.4,
    fill = 0.3,
    color1 = "chart-3",
    color2 = "chart-5",
    color3 = "chart-4",
    color4 = "chart-4",
    color5 = "chart-4",
    coreColor = "chart-4",
    ground = "transparent",
    colorUse = "speed",
    warmth = "even",
    brightness = 1,
    grain = 0,
    edgeFade = 0,
    opacity = 1,
    speed = 1,
    flow = 0.3,
    turbulence = 0.5,
    swirl = 0.4,
    thickness = 0.25,
    persistence = 0.6,
    drift = "around",
    driftSpeed = 0.2,
    autoStir = true,
    autoStrength = 0.6,
    bounceEdges = false,
    bounce = 0.4,
    flowTo = "down",
    paused = false,
    glow = 0.5,
    shading = 0.4,
    haze = 0.5,
    roughness = 0.3,
    lightTurn = 0.5,
    shimmer = 0,
    followPointer = true,
    pointerPull = 1,
    pointerSize = 1,
    force = 0.8,
    momentum = 0.5,
    addPowder = false,
    magnetism = 1,
    catchUp = 0.15,
    clickSplash = true,
    splashSize = 1,
    rippleStrength = 0.5,
    rippleSize = 1,
    start = "none",
    entrance = true,
    seed = 108,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    style,
    children,
    ref,
    ...rest
  } = withPreset<FluidProps>({ ...asked, preset: fluidHomes[asked.look ?? "ether"] }, fluidPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const act = useRef<((name: string, at?: { x: number; y: number }) => void) | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);

  // Over the whole window the box lets the pointer through to the page, so it listens there.
  useEffect(() => {
    const box = own.current;
    if (area !== "page" || !box) return;
    const types = ["pointermove", "pointerdown", "pointerup", "pointercancel"] as const;
    const hand = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && box.contains(target)) return;
      // A press on one of the page's own controls is the control's.
      if (
        event.type === "pointerdown" &&
        target?.closest("a, button, input, select, textarea, label")
      )
        return;
      const { pointerId, clientX, clientY } = event;
      box.dispatchEvent(new PointerEvent(event.type, { pointerId, clientX, clientY }));
    };
    for (const type of types) window.addEventListener(type, hand);
    return () => {
      for (const type of types) window.removeEventListener(type, hand);
    };
  }, [area]);

  useImperativeHandle(ref, () =>
    Object.assign(own.current as HTMLDivElement, {
      splash: (point?: { x: number; y: number }) => act.current?.("splash", point),
    }),
  );

  return (
    <div
      {...rest}
      ref={own}
      data-slot="fluid"
      data-fluid={look}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      className={fluidStyles({ area }).root({ className })}
      style={ground === "transparent" ? style : { backgroundColor: tokenColor(ground), ...style }}
    >
      <FluidDrawing
        key={look}
        box={own}
        look={withinLimits({
          look,
          quality,
          scale,
          detail,
          threadWidth,
          angle,
          offsetX,
          offsetY,
          foldX,
          foldY,
          ribbonWidth,
          depth,
          spikeHeight,
          sharpness,
          tilt,
          source,
          spacing,
          spread,
          stretch,
          fill,
          color1,
          color2,
          color3,
          color4,
          color5,
          coreColor,
          ground,
          colorUse,
          warmth,
          brightness,
          grain,
          edgeFade,
          opacity,
          speed,
          flow,
          turbulence,
          swirl,
          thickness,
          persistence,
          drift,
          driftSpeed,
          autoStir,
          autoStrength,
          bounceEdges,
          bounce,
          flowTo,
          glow,
          shading,
          haze,
          roughness,
          lightTurn,
          shimmer,
          followPointer,
          pointerPull,
          pointerSize,
          force,
          momentum,
          addPowder,
          magnetism,
          catchUp,
          clickSplash,
          splashSize,
          rippleStrength,
          rippleSize,
          start,
          entrance,
          seed,
        })}
        quiet={{ quietZone, quietPadding, quietFeather, quietShape }}
        onScreen={onScreen}
        still={still}
        paused={paused}
        act={act}
      />
      {children}
    </div>
  );
}
