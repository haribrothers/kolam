"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { tokenMs } from "../../system/spring-curve";
import { CopyButton } from "../copy-button";
import { Icon } from "../icon";
import { secretRevealPresets } from "./presets";
import { type SecretRevealProps, secretRevealStyles } from "./styles";

/**
 * A masked secret, such as an API key. Show reveals it one character at a time from start to end,
 * the whole key within `speed` (600 ms); Hide masks it again; Copy copies the whole value and says
 * Copied for 2 seconds. The value is in the page only while it shows, and it masks itself again
 * when the page is hidden. With reduced motion the whole key shows at once.
 */
export function SecretReveal(props: SecretRevealProps) {
  const {
    value,
    label = "API key",
    mask = "•",
    speed = 600,
    defaultShown = false,
    className,
    ...rest
  } = withPreset(props, secretRevealPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const id = useId();
  const [shown, setShown] = useState(defaultShown);
  // The real characters stay a moment after Hide, so they can sink back under their masks.
  const [present, setPresent] = useState(defaultShown);
  // Revealed a frame after the characters arrive, so each one has a place to rise from.
  const [revealed, setRevealed] = useState(defaultShown);
  const chars = [...value];

  useEffect(() => {
    if (shown) {
      setPresent(true);
      if (still || typeof requestAnimationFrame !== "function") return setRevealed(true);
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setRevealed(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    setRevealed(false);
    const timer = setTimeout(
      () => setPresent(false),
      still ? 0 : tokenMs(root.current, "--duration-base", 200),
    );
    return () => clearTimeout(timer);
  }, [shown, still]);

  // Hidden again whenever the page is.
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") setShown(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  // Each character waits its share of `speed`; hiding runs back from the end at once.
  const each = shown && !still ? speed / Math.max(1, chars.length) : 0;
  const styles = secretRevealStyles();
  return (
    <div
      {...rest}
      ref={root}
      data-slot="secret-reveal"
      data-shown={revealed ? "" : undefined}
      data-still={still ? "" : undefined}
      className={`group/secret ${styles.root({ className })}`}
      style={{ "--k-each": `${each}ms` } as CSSProperties}
    >
      <span id={`${id}-label`} className={styles.label()}>
        {label}
      </span>
      <div className={styles.field()}>
        <span id={`${id}-value`} className={styles.text()} data-testid="secret-value">
          {present ? (
            chars.map((char, at) => (
              // A character's place in the key is what it is.
              <span key={at} className={styles.cell()} style={{ "--k-at": at } as CSSProperties}>
                <span aria-hidden="true" className={styles.mask()}>
                  {mask}
                </span>
                <span className={styles.char()}>{char}</span>
              </span>
            ))
          ) : (
            <>
              <span aria-hidden="true" className="select-none text-muted-foreground">
                {mask.repeat(chars.length)}
              </span>
              <span className="sr-only">Hidden</span>
            </>
          )}
        </span>
        <button
          type="button"
          className={styles.toggle()}
          aria-pressed={shown}
          aria-controls={`${id}-value`}
          aria-describedby={`${id}-label`}
          onClick={() => setShown((now) => !now)}
        >
          <Icon name={shown ? "eye-off" : "eye"} />
          {shown ? "Hide" : "Show"}
        </button>
        <CopyButton value={value} label="Copy" variant="inline" aria-describedby={`${id}-label`} />
      </div>
    </div>
  );
}
