"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { clamp, useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { imageMorphPresets } from "./presets";
import { type ImageMorphLook, type ImageMorphProps, imageMorphStyles } from "./styles";

/** It has no words on top of it, so it has no quiet zone. */
const quiet = {
  quietZone: "off",
  quietPadding: 0,
  quietFeather: 0,
  quietShape: "box",
} as const;

/** How far a swipe goes before it turns the image, in px. */
const swipe = 40;

/**
 * A slideshow whose images melt into each other over `--duration-slower`. Turn it with its buttons,
 * the arrow keys or a swipe. The real images stay in the page under the drawing; with reduced
 * motion and without WebGL2 they cross-fade.
 */
export function ImageMorph(props: ImageMorphProps) {
  const {
    images,
    label = "Images",
    index: held,
    defaultIndex = 0,
    onIndexChange,
    transition = "melt",
    strength = 1,
    scale = 1.5,
    className,
    onKeyDown,
    onPointerDown,
    onPointerUp,
    ref,
    ...rest
  } = withPreset(props, imageMorphPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = imageMorphStyles();
  const [kept, setKept] = useState(defaultIndex);
  const [way, setWay] = useState(1);
  const from = useRef<number | undefined>(undefined);
  const count = images.length;
  const index = count > 0 ? (((held ?? kept) % count) + count) % count : 0;
  const look: ImageMorphLook = {
    transition,
    strength: clamp(strength, 0, 2),
    scale: clamp(scale, 0.5, 4),
    index,
    way,
  };
  const { canvas, failed } = useBackground(
    own,
    () => import("./image-morph.engine").then((engine) => engine.createImageMorph),
    { settings: look, quiet, running: onScreen, still },
  );

  const turn = (by: number) => {
    if (count < 2) return;
    const next = (index + by + count) % count;
    setWay(by);
    setKept(next);
    onIndexChange?.(next);
  };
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
    from.current = (event.target as Element).closest("button") ? undefined : event.clientX;
  };
  const released = (event: PointerEvent<HTMLElement>) => {
    onPointerUp?.(event);
    const moved = event.clientX - (from.current ?? event.clientX);
    from.current = undefined;
    if (Math.abs(moved) < swipe) return;
    turn((moved < 0 ? 1 : -1) * (isRtl() ? -1 : 1));
  };

  return (
    <section
      {...rest}
      ref={shareRef(own, ref)}
      aria-label={label}
      aria-roledescription="slideshow"
      data-slot="image-morph"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      onKeyDown={keyed}
      onPointerDown={pressed}
      onPointerUp={released}
      className={styles.root({ className })}
    >
      {images.map(({ src, alt }, at) => {
        const near = Math.min(Math.abs(at - index), count - Math.abs(at - index)) < 2;
        return (
          <img
            // The same image may be in the list twice, and the list keeps its order.
            key={`${at} ${src}`}
            src={src}
            alt={alt}
            aria-hidden={at === index ? undefined : true}
            data-current={at === index ? "" : undefined}
            data-fallback={failed && at === index ? "" : undefined}
            loading={near ? "eager" : "lazy"}
            draggable={false}
            className={styles.image()}
          />
        );
      })}
      <div aria-hidden="true" className={styles.layer()}>
        {failed || still ? null : <canvas ref={canvas} className={styles.canvas()} />}
      </div>
      {count > 1 ? (
        <div className={styles.controls()}>
          <span aria-hidden="true" className={styles.count()}>
            {index + 1} / {count}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous image"
            onClick={() => turn(-1)}
            className={styles.turn()}
          >
            <Icon name="chevron-left" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next image"
            onClick={() => turn(1)}
            className={styles.turn()}
          >
            <Icon name="chevron-right" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" className={styles.status()}>
        Image {index + 1} of {count}: {images[index]?.alt}
      </p>
    </section>
  );
}
