"use client";

import { type FocusEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useCoarsePointer } from "../../system/pointer-canvas";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliRevealPresets } from "./presets";
import {
  type PulliRevealProps,
  pulliRevealDefaults,
  pulliRevealLimits,
  pulliRevealStyles,
} from "./styles";

type Reveal = import("./pulli-reveal.engine").Reveal;
type Stage = import("./pulli-reveal.engine").RevealStage;

/** Each effect's drawing with what they share, fetched when it is first shown. */
const engines = {
  pulli: () => import("./pulli-reveal-pulli.engine").then((engine) => engine.createPulli),
  stipple: () => import("./pulli-reveal-stipple.engine").then((engine) => engine.createStipple),
  pixel: () => import("./pulli-reveal-pixel.engine").then((engine) => engine.createPixel),
  blur: () => import("./pulli-reveal-blur.engine").then((engine) => engine.createBlur),
  stages: () => import("./pulli-reveal-stages.engine").then((engine) => engine.createStages),
};
const starter = () => import("./pulli-reveal.engine").then((engine) => engine.startReveal);

const loaded = (image: HTMLImageElement) =>
  image.complete
    ? Promise.resolve()
    : new Promise<void>((done, fail) => {
        image.addEventListener("load", () => done(), { once: true });
        image.addEventListener("error", fail, { once: true });
      });

/** The box the image scrolls through: the nearest one that scrolls, or the window. */
const viewOf = (element: HTMLElement): { top: number; height: number } => {
  for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
    if (box.scrollHeight <= box.clientHeight) continue;
    return { top: box.getBoundingClientRect().top, height: box.clientHeight };
  }
  return { top: 0, height: window.innerHeight };
};

/** Focus that the keyboard brought. A browser that can't tell counts all of it. */
const byKeyboard = (element: Element) => {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
};

const stageOrder: readonly Stage[] = ["queued", "rendering", "ready"];

/**
 * An image printed in pulli dots that swell under the pointer until they join into the photo.
 * `effect` brings it from a dither, squares, a blur or the stages of a picture being made instead,
 * and with `swap` it gives way to a second image. The real image is always in the page under the
 * drawing: it is all that shows on a touch screen, with reduced motion and where the image can't be
 * read. Keyboard focus shows the whole image. It draws only while something moves.
 */
export function PulliReveal(props: PulliRevealProps) {
  const {
    src,
    alt,
    swap = false,
    swapSrc,
    swapAlt = "",
    stageLabels = ["Queued", "Rendering", "Ready"],
    label = "Image reveal",
    className,
    ref,
    onPointerEnter,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
    ...rest
  } = withPreset<PulliRevealProps>(props, pulliRevealPresets);
  const { look, others } = splitLook(rest, pulliRevealDefaults, pulliRevealLimits);
  const own = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const second = useRef<HTMLImageElement | null>(null);
  const engine = useRef<Reveal | null>(null);
  const still = useStill(own);
  const coarse = useCoarsePointer();
  const onScreen = useOnScreen(own);
  const [seen, setSeen] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState<Stage>("queued");
  const [finished, setFinished] = useState(false);
  /** The pointer or the focus is on it, for the plain swap without a drawing. */
  const [asked, setAsked] = useState(false);
  const draws = !still && !coarse && !failed;
  const swaps = swap && swapSrc !== undefined;
  if (onScreen && !seen) setSeen(true);
  const latest = useRef({ look, onScreen });
  latest.current = { look, onScreen };
  const styles = pulliRevealStyles();
  const { effect, trigger } = look;
  const staged = effect === "stages";

  useEffect(() => {
    const [box, surface, first] = [own.current, canvas.current, image.current];
    if (!seen || !draws || !box || !surface || !first) return;
    let stopped = false;
    const last = (swaps && second.current) || first;
    const begin = async () => {
      const [start, create] = await Promise.all([
        starter(),
        engines[effect](),
        loaded(first),
        loaded(last),
      ]);
      if (stopped) return;
      const made = start(box, surface, create, { first, last }, latest.current.look, (now) => {
        setStage(now);
        if (now === "ready") setFinished(true);
      });
      if (!made) return setFailed(true);
      engine.current = made;
      made.run(latest.current.onScreen);
      setDrawn(true);
    };
    begin().catch(() => {
      if (!stopped) setFailed(true);
    });
    return () => {
      stopped = true;
      engine.current?.stop();
      engine.current = null;
      setDrawn(false);
      setStage("queued");
    };
  }, [seen, draws, effect, swaps, src, swapSrc]);

  const key = JSON.stringify(look);
  useEffect(() => {
    if (key) engine.current?.update(latest.current.look);
  }, [key]);
  useEffect(() => {
    if (drawn) engine.current?.run(onScreen);
  }, [onScreen, drawn]);

  // The page's scroll shows it: nothing while its middle is at the bottom edge, all of it once
  // that has reached the middle of the screen.
  useEffect(() => {
    const box = own.current;
    if (!box || !drawn || trigger !== "scroll" || !onScreen) return;
    const follow = () => {
      const view = viewOf(box);
      const place = box.getBoundingClientRect();
      const middle = (place.top + place.height / 2 - view.top) / view.height;
      engine.current?.scroll(Math.min(1, Math.max(0, (1 - middle) * 2)));
    };
    follow();
    document.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    return () => {
      document.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [drawn, trigger, onScreen]);

  const placeOf = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  /** Squares and stages run over all of the image, whichever way the pointer starts them. */
  const all = trigger === "hover" || (trigger === "pointer" && (effect === "pixel" || staged));

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields, and this holds an image
    <div
      // biome-ignore lint/a11y/noNoninteractiveTabindex: focus shows the whole image, as hover does
      tabIndex={0}
      role="group"
      aria-label={label}
      {...others}
      ref={shareRef(own, ref)}
      data-slot="pulli-reveal"
      data-effect={effect}
      data-still={still ? "" : undefined}
      data-drawn={drawn ? "" : undefined}
      className={styles.root({ className })}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        // A finger scrolls past the drawing. Where there is none, holding it shows a second image.
        if (event.pointerType === "touch" && draws) return;
        setAsked(true);
        if (all) engine.current?.whole(true, placeOf(event));
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.pointerType === "touch") return;
        if (trigger === "pointer") engine.current?.point(placeOf(event));
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setAsked(false);
        engine.current?.point();
        if (!event.currentTarget.contains(document.activeElement)) engine.current?.whole(false);
      }}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        if (!byKeyboard(event.target)) return;
        setAsked(true);
        const { offsetWidth, offsetHeight } = event.currentTarget;
        engine.current?.whole(true, { x: offsetWidth / 2, y: offsetHeight / 2 });
      }}
      onBlur={(event) => {
        onBlur?.(event);
        setAsked(false);
        engine.current?.whole(false);
      }}
    >
      <img ref={image} src={src} alt={alt} className={styles.image()} />
      {swaps ? (
        <img
          ref={second}
          src={swapSrc}
          alt={swapAlt}
          data-waiting={drawn || asked ? undefined : ""}
          className={styles.swap()}
        />
      ) : null}
      {draws ? (
        // A canvas for each effect, so none starts from what another one left.
        <span key={effect} aria-hidden="true" className="contents">
          <canvas ref={canvas} data-drawn={drawn ? "" : undefined} className={styles.canvas()} />
        </span>
      ) : null}
      {staged ? (
        <>
          <span aria-hidden="true" data-shown={drawn ? "" : undefined} className={styles.chip()}>
            <span data-stage={stage} className={styles.light()} />
            {stageLabels[stageOrder.indexOf(stage)]}
          </span>
          {/* Only the end is news. It is said once, however often the picture is made again. */}
          <span role="status" className="sr-only">
            {finished ? stageLabels[2] : ""}
          </span>
        </>
      ) : null}
    </div>
  );
}
