"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { imageMorphHomes, imageMorphPresets } from "./presets";
import { type ImageMorphLook, type ImageMorphProps, imageMorphStyles } from "./styles";

/** Each transition's drawing, fetched when it is first shown. */
const morphEngines = {
  melt: () => import("./image-morph-melt.engine").then((engine) => engine.createMelt),
  wipe: () => import("./image-morph-wipe.engine").then((engine) => engine.createWipe),
  bend: () => import("./image-morph-bend.engine").then((engine) => engine.createBend),
  ripple: () => import("./image-morph-ripple.engine").then((engine) => engine.createRipple),
  whirl: () => import("./image-morph-whirl.engine").then((engine) => engine.createWhirl),
};

/** It has no words on top of it, so it has no quiet zone. */
const quiet = { quietZone: "off", quietPadding: 0, quietFeather: 0, quietShape: "box" } as const;

/** How far a swipe goes before it turns the slide, in px. */
const swipe = 40;

interface DrawingProps {
  box: RefObject<HTMLElement | null>;
  look: ImageMorphLook;
  running: boolean;
  still: boolean;
  onFail: (failed: boolean) => void;
}

/** The canvas one transition draws on. Each gets its own, so none inherits another's. */
function MorphDrawing({ box, look, running, still, onFail }: DrawingProps) {
  const { canvas, failed } = useBackground(box, morphEngines[look.transition], {
    settings: look,
    quiet,
    running,
    still,
  });
  useEffect(() => onFail(failed), [failed, onFail]);
  return (
    <div aria-hidden="true" className={imageMorphStyles().layer()}>
      {failed || still ? null : <canvas ref={canvas} className={imageMorphStyles().canvas()} />}
    </div>
  );
}

/**
 * A slideshow whose images change with a moving picture: they melt, a wavering edge pushes one
 * across, rings carry it out, it twists into the next, or, with `transition="bend"`, a tall edge
 * of glass the hand drags pulls the next slide in, bending the titles and images near it. Turn it
 * with its buttons, the arrow keys or a swipe. The real slides stay in the page under the drawing;
 * with reduced motion and without WebGL2 they cross-fade.
 */
export function ImageMorph(props: ImageMorphProps) {
  const asked = withPreset<ImageMorphProps>(props, imageMorphPresets);
  // What is left open comes from the preset made for the transition.
  const {
    images,
    label = "Images",
    index: given,
    defaultIndex = 0,
    onIndexChange,
    transition = "melt",
    duration = 1,
    strength = 1,
    scale = 1.5,
    fringe = 0.3,
    idleDrift = 0,
    autoplay = false,
    autoplayDelay = 5,
    loop = true,
    captions = false,
    arrows = true,
    dots = false,
    radius = 16,
    overlay = 0,
    seed = 7,
    dragPull = 1,
    shine = 0.6,
    titleSize = 1,
    imageSize = 0.6,
    groundColor = "chart-1",
    titleColor = "foreground",
    paused = false,
    className,
    onKeyDown,
    onPointerDown,
    onPointerUp,
    ref,
    ...rest
  } = withPreset<ImageMorphProps>(
    { ...asked, preset: imageMorphHomes[asked.transition ?? "melt"] },
    imageMorphPresets,
  );
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = imageMorphStyles();
  const [kept, setKept] = useState(defaultIndex);
  const [way, setWay] = useState(1);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const from = useRef<number | undefined>(undefined);
  const count = images.length;
  const index = count > 0 ? (((given ?? kept) % count) + count) % count : 0;
  const bend = transition === "bend";
  const look: ImageMorphLook = {
    transition,
    duration: clamp(duration, 0.5, 4),
    strength: clamp(strength, 0, 2),
    scale: clamp(scale, 0.5, 4),
    fringe: clamp(fringe, 0, 1),
    idleDrift: clamp(idleDrift, 0, 1),
    seed,
    dragPull: clamp(dragPull, 0.5, 2),
    shine: clamp(shine, 0, 1),
    index,
    count,
    loop,
    way,
  };

  const turn = (by: number) => {
    const next = index + by;
    if (count < 2 || (!loop && (next < 0 || next >= count))) return;
    setWay(Math.sign(by));
    setKept((next + count) % count);
    onIndexChange?.((next + count) % count);
  };
  const latest = useRef(turn);
  latest.current = turn;
  // A drag on the glass that goes past a third turns the slide from the drawing.
  useEffect(() => {
    const box = own.current;
    const turned = (event: Event) => latest.current((event as CustomEvent<number>).detail);
    box?.addEventListener("morph-turn", turned);
    return () => box?.removeEventListener("morph-turn", turned);
  }, []);
  const plays = autoplay && playing && !paused && onScreen && !still && count > 1;
  useEffect(() => {
    if (!plays) return;
    const timer = setTimeout(() => latest.current(1), clamp(autoplayDelay, 1, 30) * 1000);
    return () => clearTimeout(timer);
  }, [plays, autoplayDelay, index]);

  const isRtl = () => own.current !== null && getComputedStyle(own.current).direction === "rtl";
  const keyed = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || event.defaultPrevented) return;
    event.preventDefault();
    turn(isRtl() ? -by : by);
  };
  const pressed = (event: PointerEvent<HTMLElement>) => {
    onPointerDown?.(event);
    // The glass follows the drag itself.
    const control = (event.target as Element).closest("button");
    from.current = control || (bend && !failed && !still) ? undefined : event.clientX;
  };
  const released = (event: PointerEvent<HTMLElement>) => {
    onPointerUp?.(event);
    const moved = event.clientX - (from.current ?? event.clientX);
    from.current = undefined;
    if (Math.abs(moved) < swipe) return;
    turn((moved < 0 ? 1 : -1) * (isRtl() ? -1 : 1));
  };
  const at = images[index];
  const frame = {
    borderRadius: radius,
    // The drawing sets its own length; without one the slides cross-fade over the slower duration.
    "--morph-length": "var(--duration-slower)",
    "--morph-title": clamp(titleSize, 0.5, 2),
    "--morph-picture": `${clamp(imageSize, 0.2, 1) * 100}%`,
  } as CSSProperties;

  return (
    <section
      {...rest}
      ref={shareRef(own, ref)}
      aria-label={label}
      aria-roledescription="slideshow"
      data-slot="image-morph"
      data-transition={transition}
      data-still={still ? "" : undefined}
      data-paused={onScreen && !paused ? undefined : ""}
      onKeyDown={keyed}
      onPointerDown={pressed}
      onPointerUp={released}
      className={styles.root({ className })}
      style={frame}
    >
      {images.map(({ src, alt, title, ground }, place) => {
        const near = Math.min(Math.abs(place - index), count - Math.abs(place - index)) < 2;
        const shown = place === index;
        const image = (
          <img
            src={src}
            alt={alt}
            loading={near ? "eager" : "lazy"}
            draggable={false}
            className={bend ? styles.picture() : styles.image()}
          />
        );
        return (
          <div
            // The same image may be in the list twice, and the list keeps its order.
            key={`${place} ${src}`}
            data-slide=""
            aria-hidden={shown ? undefined : true}
            data-current={shown ? "" : undefined}
            data-fallback={failed && shown ? "" : undefined}
            className={styles.slide()}
            style={
              bend
                ? {
                    // Softened with the page's own background, so its title stays readable.
                    background: `color-mix(in oklab, ${tokenColor(ground ?? groundColor)} 40%, var(--background))`,
                  }
                : undefined
            }
          >
            {bend ? (
              <div className={styles.framed()}>
                {title ? (
                  <p
                    data-title=""
                    className={styles.title()}
                    style={{ color: tokenColor(titleColor) }}
                  >
                    {title}
                  </p>
                ) : null}
                {image}
              </div>
            ) : (
              image
            )}
          </div>
        );
      })}
      <MorphDrawing
        key={transition}
        box={own}
        look={look}
        running={onScreen && !paused}
        still={still}
        onFail={setFailed}
      />
      {overlay > 0 ? (
        <div className={styles.scrim()} style={{ opacity: clamp(overlay, 0, 1) }} />
      ) : null}
      {captions && at ? <p className={styles.caption()}>{at.title ?? at.alt}</p> : null}
      {count > 1 ? (
        <div className={styles.controls()}>
          {dots ? (
            <div className={styles.dots()}>
              {images.map((image, place) => (
                <button
                  // The same image may be in the list twice.
                  key={`${place} ${image.src}`}
                  type="button"
                  aria-label={`Slide ${place + 1}`}
                  aria-current={place === index ? "true" : undefined}
                  data-current={place === index ? "" : undefined}
                  onClick={() => turn(place - index)}
                  className={styles.dot()}
                />
              ))}
            </div>
          ) : (
            <span aria-hidden="true" className={styles.count()}>
              {index + 1} / {count}
            </span>
          )}
          {autoplay ? (
            <Button
              variant="outline"
              size="icon"
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              onClick={() => setPlaying(!playing)}
              className={styles.turn()}
            >
              <Icon name={playing ? "pause" : "play"} />
            </Button>
          ) : null}
          {arrows ? (
            <>
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous image"
                disabled={!loop && index === 0}
                onClick={() => turn(-1)}
                className={styles.turn()}
              >
                <Icon name="chevron-left" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next image"
                disabled={!loop && index === count - 1}
                onClick={() => turn(1)}
                className={styles.turn()}
              >
                <Icon name="chevron-right" />
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
      <p aria-live="polite" className={styles.status()}>
        Image {index + 1} of {count}: {at?.alt}
      </p>
    </section>
  );
}
