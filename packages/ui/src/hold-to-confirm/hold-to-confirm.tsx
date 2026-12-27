"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { withPreset } from "../../system/preset";
import { tokenEase, tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { holdToConfirmPresets } from "./presets";
import { type HoldToConfirmProps, holdDescription, holdToConfirmStyles } from "./styles";

/** How long the done label shows before the button is ready again, in ms. */
const doneFor = 1600;

/**
 * A button that confirms only when it is held: press and hold the pointer, Enter or Space for
 * `duration` seconds (1.2 s) and a fill in `primary` at 20% grows across it, then `onConfirm`
 * runs. Let go early and the fill empties again. The fill shows progress, so it still fills with
 * reduced motion. Screen readers hear its name and "Press and hold to confirm."
 *
 * It never replaces the confirmation dialog or re-authentication a destructive action needs.
 */
export function HoldToConfirm(props: HoldToConfirmProps) {
  const {
    onConfirm,
    duration: seconds = 1.2,
    tone = "primary",
    doneLabel,
    release = 0.35,
    variant = "outline",
    disabled,
    className,
    children,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    onKeyDown,
    onKeyUp,
    onBlur,
    "aria-describedby": describedBy,
    ...rest
  } = withPreset(props, holdToConfirmPresets);
  const duration = Math.min(3, Math.max(0.6, seconds)) * 1000;
  const fill = useRef<HTMLSpanElement | null>(null);
  const run = useRef<Animation | null>(null);
  const holding = useRef(false);
  const [done, setDone] = useState(false);
  const confirm = useRef(onConfirm);
  confirm.current = onConfirm;
  const description = useId();
  const styles = holdToConfirmStyles({ tone });

  /** How full the fill is now, 0 to 1, read from where its animation has got to. */
  const progress = useCallback(() => {
    const element = fill.current;
    if (!element) return 0;
    // "matrix(a, b, c, d, e, f)": a is the width it has grown to.
    const scale = Number.parseFloat(
      /matrix\(([^,]+)/.exec(getComputedStyle(element).transform)?.[1] ?? "0",
    );
    return Number.isFinite(scale) ? Math.min(1, Math.max(0, scale)) : 0;
  }, []);

  const start = useCallback(() => {
    const element = fill.current;
    if (!element || holding.current || done || disabled) return;
    holding.current = true;
    const from = run.current ? progress() : 0;
    run.current?.cancel();
    if (typeof element.animate !== "function") return;
    const animation = element.animate(
      [{ transform: `scaleX(${from})` }, { transform: "scaleX(1)" }],
      {
        duration: duration * (1 - from),
        easing: "linear",
        fill: "forwards",
      },
    );
    run.current = animation;
    animation.onfinish = () => {
      if (run.current !== animation) return;
      holding.current = false;
      setDone(true);
      confirm.current?.();
    };
  }, [disabled, done, duration, progress]);

  const stop = useCallback(() => {
    const element = fill.current;
    if (!holding.current || !element) return;
    holding.current = false;
    const from = progress();
    run.current?.cancel();
    if (typeof element.animate !== "function") return;
    // Empties faster than it filled, on the standard ease, so letting go reads as a release.
    run.current = element.animate([{ transform: `scaleX(${from})` }, { transform: "scaleX(0)" }], {
      duration: Math.max(
        tokenMs(element, "--duration-fast", 120),
        duration * from * Math.min(1, Math.max(0.1, release)),
      ),
      easing: tokenEase(element, "--ease-standard"),
      fill: "forwards",
    });
  }, [duration, progress, release]);

  // Once confirmed, it holds full for a moment, then empties and is ready again.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      const element = fill.current;
      run.current?.cancel();
      run.current =
        element && typeof element.animate === "function"
          ? element.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
              duration: tokenMs(element, "--duration-slow", 320),
              easing: tokenEase(element, "--ease-standard"),
              fill: "forwards",
            })
          : null;
      setDone(false);
    }, doneFor);
    return () => clearTimeout(timer);
  }, [done]);

  useEffect(() => () => run.current?.cancel(), []);

  const held = (event: KeyboardEvent<HTMLButtonElement>) =>
    event.key === "Enter" || event.key === " ";

  return (
    <>
      <Button
        {...rest}
        variant={variant}
        disabled={disabled}
        data-slot="button"
        data-hold-to-confirm=""
        data-done={done ? "" : undefined}
        aria-describedby={[description, describedBy].filter(Boolean).join(" ")}
        className={styles.root({ className })}
        // A click alone never confirms; only a completed hold does.
        onClick={(event) => event.preventDefault()}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerDown?.(event);
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          start();
        }}
        onPointerUp={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerUp?.(event);
          stop();
        }}
        onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerLeave?.(event);
          stop();
        }}
        onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => {
          onPointerCancel?.(event);
          stop();
        }}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          if (!held(event)) return;
          // Enter and Space would click the button; holding them fills it instead.
          event.preventDefault();
          if (!event.repeat) start();
        }}
        onKeyUp={(event: KeyboardEvent<HTMLButtonElement>) => {
          onKeyUp?.(event);
          if (!held(event)) return;
          event.preventDefault();
          stop();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          stop();
        }}
      >
        <span
          ref={fill}
          aria-hidden="true"
          data-slot="hold-to-confirm"
          data-motion-essential=""
          className={styles.fill()}
          style={{ transform: "scaleX(0)" }}
        />
        <span className={styles.label()}>{done && doneLabel ? doneLabel : children}</span>
      </Button>
      {/* Beside the button, not in it, so it describes the button without joining its name. */}
      <span id={description} className={styles.description()}>
        {holdDescription}
      </span>
    </>
  );
}
