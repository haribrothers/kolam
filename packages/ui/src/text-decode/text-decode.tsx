"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance } from "../../system/entrance";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { isSpace, lettersOf, wordsOf } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { textDecodePresets } from "./presets";
import {
  layersOf,
  paintedLook,
  type TextDecodeEngine,
  type TextDecodeLook,
  type TextDecodeProps,
  textDecodeDefaults,
  textDecodeLimits,
  textDecodeStyles,
} from "./styles";

/**
 * Text whose letters pass through other glyphs and land as the words, once when it comes into
 * view, again on hover, focus or click, or in a loop with a button to pause it. Screen readers
 * read the words from the start, copying copies the words, and with reduced motion they are
 * simply there.
 */
export function TextDecode(props: TextDecodeProps) {
  const { look, others } = splitLook(
    withPreset(props, textDecodePresets),
    textDecodeDefaults as TextDecodeLook,
    textDecodeLimits,
  );
  const { text, as: Element = "span", className, ref, ...rest } = others;
  const own = useRef<HTMLElement | null>(null);
  const engine = useRef<TextDecodeEngine | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.5);
  const [held, setHeld] = useState(false);
  const { trigger, loop, loopDelay, radius, hoverIntensity, ...shape } = look;
  const run = useEntrance({
    trigger: trigger === "load" ? "load" : "in-view",
    seen,
    still,
    again: JSON.stringify([text, trigger, shape]),
  });
  const plays = trigger === "in-view" || trigger === "load" || look.intro;
  const letters = wordsOf(text).flatMap((word) => (isSpace(word) ? [word] : lettersOf(word)));
  const layers = layersOf(look);
  const latest = useRef({ letters, look, plays });
  latest.current = { letters, look, plays };

  // The part that draws the effect is fetched when it is first shown. Until it is here the words
  // wait unseen, if they are to start as glyphs; without script the page simply shows them.
  const bands = look.effect === "signal" || look.effect === "static";
  const [made, setMade] = useState<{ bands: boolean; failed?: boolean }>();
  useEffect(() => {
    if (still) return;
    let live = true;
    const start = (create: (look: TextDecodeLook, scrambled: boolean) => TextDecodeEngine) => {
      if (!live) return;
      const { look: now } = latest.current;
      engine.current = create(paintedLook(now), now.intro);
      setMade({ bands });
    };
    const part = bands
      ? import("./text-decode-bands.engine").then((found) => start(found.createBands))
      : import("./text-decode-letters.engine").then((found) => start(found.createLetters));
    part.catch(() => live && setMade({ bands, failed: true }));
    return () => {
      live = false;
      engine.current?.setStill(true);
      engine.current?.destroy();
      engine.current = null;
      setMade(undefined);
    };
  }, [bands, still]);
  const drawn = JSON.stringify([text, look]);
  useLayoutEffect(() => {
    if (made && own.current) engine.current?.update(letters, paintedLook(look), own.current);
  }, [drawn, made]);
  useEffect(() => {
    if (made) engine.current?.setActive(onScreen);
  }, [onScreen, made]);
  useEffect(() => {
    if (made) engine.current?.setHeld(held && loop);
  }, [held, loop, made]);
  useEffect(() => {
    // One that waits for the pointer still plays when a setting changes, so the change shows.
    if (made && (run > 1 || (run === 1 && latest.current.plays))) engine.current?.play();
  }, [run, made]);
  const waits = run >= 0 && !still && !made && look.intro;

  const asks = !still && (trigger === "hover" || trigger === "click");
  const again = () => {
    if (trigger === "click" && look.clickMode === "toggle" && engine.current?.showsWords)
      engine.current.scramble();
    else engine.current?.play();
  };
  const point = (event: PointerEvent) =>
    engine.current?.point({ x: event.clientX, y: event.clientY });
  const unpoint = () => engine.current?.point();
  const styles = textDecodeStyles();
  const words = (
    <>
      <span className={styles.full()}>{text}</span>
      <span aria-hidden="true" className={styles.layers()}>
        {layers.map((role, at) => (
          <span
            key={`${role} ${at}`}
            data-layer={role}
            className={role === "base" ? styles.base() : styles.over()}
          >
            {letters.map((letter, place) => {
              const key = `${place} ${letter}`;
              if (isSpace(letter)) return <span key={key}>{letter}</span>;
              return (
                <span key={key} data-letter="" className={styles.letter()}>
                  <span>{letter}</span>
                  <span className={styles.glyph()} />
                  <span className={styles.glyph()} />
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );

  const Root = Element === "span" ? "span" : "div";
  return (
    <Root
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="text-decode"
      data-effect={look.effect}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <Element className={styles.text({ waits })}>
        {asks ? (
          // biome-ignore lint/a11y/useSemanticElements: a real button can't hold a wrapped headline
          <span
            role="button"
            tabIndex={0}
            className={styles.target()}
            onClick={trigger === "click" ? again : undefined}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              again();
            }}
            onPointerEnter={() => {
              if (trigger === "hover" && radius <= 0 && !engine.current?.running) again();
            }}
            onPointerMove={point}
            onPointerLeave={unpoint}
            onPointerCancel={unpoint}
          >
            {words}
          </span>
        ) : (
          <span className="relative block" onPointerMove={point} onPointerLeave={unpoint}>
            {words}
          </span>
        )}
      </Element>
      {loop && !still ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={held ? "Play the text" : "Pause the text"}
          onClick={() => setHeld(!held)}
          className={styles.pause()}
        >
          <Icon name={held ? "play" : "pause"} />
        </Button>
      ) : null}
    </Root>
  );
}
