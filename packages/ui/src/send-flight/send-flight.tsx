"use client";

import { useEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { sendFlightPresets } from "./presets";
import { type SendFlightProps, sendFlightKeyframes, sendFlightStyles, sheetShapes } from "./styles";

type Phase = "ready" | "sending" | "sent" | "failed";

/** Waits for an animation, or at once where there is none (an old browser, or a test). */
const ended = (run: Animation | undefined) => run?.finished.catch(() => {}) ?? Promise.resolve();

/**
 * A Send button. Activated, it folds into a paper plane while `onSend` runs; when it resolves the
 * plane flies off and the button comes back showing the done label ("Sent"), and when it rejects
 * the plane drops and the button shows "Retry". It sends once per press, however the flight is
 * cut short. With reduced motion the label changes with a fade.
 */
export function SendFlight(props: SendFlightProps) {
  const {
    onSend,
    label = "Send",
    doneLabel = "Sent",
    retryLabel = "Retry",
    flight = "rise",
    hold = 2400,
    icon,
    className,
    disabled,
    ref,
    ...rest
  } = withPreset(props, sendFlightPresets);
  const button = useRef<HTMLButtonElement | null>(null);
  const sheet = useRef<HTMLSpanElement | null>(null);
  const still = useStill(button);
  const [phase, setPhase] = useState<Phase>("ready");
  const [flying, setFlying] = useState(false);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Busy while it sends. The button keeps aria-busy for its own spinner, so it is set here.
  useEffect(() => {
    if (phase === "sending") button.current?.setAttribute("aria-busy", "true");
    else button.current?.removeAttribute("aria-busy");
  }, [phase]);

  /** Folds the sheet into the plane, then sends it off or lets it fall, depending on `sent`. */
  const fly = async (sending: Promise<boolean>) => {
    const node = sheet.current;
    const owner = button.current;
    if (still || !node || !owner || typeof node.animate !== "function") return sending;
    setFlying(true);
    const base = tokenMs(owner, "--duration-base", 200);
    const ease = tokenEase(owner, "--ease-standard");
    const mirror = getComputedStyle(owner).direction === "rtl" ? -1 : 1;
    node.style.clipPath = sheetShapes.plane;
    const fold = node.animate([{ clipPath: sheetShapes.flat }, { clipPath: sheetShapes.plane }], {
      duration: base * 1.4,
      easing: ease,
      fill: "forwards",
    });
    // Folded, the plane bobs a little while it waits for the send to finish.
    await ended(fold);
    const bob = node.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-2px) rotate(-2deg)" }],
      {
        duration: base * 2,
        direction: "alternate",
        iterations: Number.POSITIVE_INFINITY,
        easing: ease,
      },
    );
    const ok = await sending;
    bob.cancel();
    const width = owner.getBoundingClientRect().width || 96;
    const x = (far: number) => `${mirror * far * width}px`;
    const away =
      flight === "rise"
        ? [
            { transform: "translate(0,0) rotate(0)", opacity: 1 },
            {
              transform: `translate(${x(0.35)},-6px) rotate(${mirror * -8}deg)`,
              opacity: 1,
              offset: 0.3,
            },
            {
              transform: `translate(${x(1.6)},-${width * 0.9}px) rotate(${mirror * -32}deg) scale(.5)`,
              opacity: 0,
            },
          ]
        : [
            { transform: "translate(0,0)", opacity: 1 },
            { transform: `translate(${x(-0.06)},0)`, opacity: 1, offset: 0.2 },
            { transform: `translate(${x(2)},-4px) scale(.7)`, opacity: 0 },
          ];
    const drop = [
      { transform: "translate(0,0) rotate(0)", opacity: 1 },
      {
        transform: `translate(${x(0.08)},-4px) rotate(${mirror * -6}deg)`,
        opacity: 1,
        offset: 0.25,
      },
      {
        transform: `translate(${x(0.16)},${width * 0.45}px) rotate(${mirror * 50}deg)`,
        opacity: 0,
      },
    ];
    await ended(
      node.animate(ok ? away : drop, {
        duration: tokenMs(owner, ok ? "--duration-slower" : "--duration-slow", 480),
        easing: tokenEase(owner, ok ? "--ease-in-out" : "--ease-exit"),
        fill: "forwards",
      }),
    );
    for (const run of node.getAnimations()) run.cancel();
    node.style.clipPath = "";
    setFlying(false);
    // The button springs back to its own size under its new label.
    owner.animate([{ transform: "scale(.9)" }, { transform: "scale(1)" }], {
      ...springCurve(readSpringToken(owner, "--spring-snappy")),
    });
    return ok;
  };

  const send = async () => {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(timer.current);
    setPhase("sending");
    // Called once, before any animation starts, so a cut-short flight never sends twice.
    const sending = Promise.resolve()
      .then(() => onSend?.())
      .then(
        () => true,
        () => false,
      );
    const ok = await fly(sending);
    busy.current = false;
    setPhase(ok ? "sent" : "failed");
    if (ok && hold > 0) timer.current = setTimeout(() => setPhase("ready"), hold);
  };

  const shown = phase === "sent" ? doneLabel : phase === "failed" ? retryLabel : label;
  const styles = sendFlightStyles();
  return (
    <Button
      {...rest}
      ref={(node) => {
        button.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      // Named by what it shows, so the announcement inside isn't read into its name.
      aria-label={rest["aria-label"] ?? shown}
      data-send-flight={phase}
      data-flight={flying ? "" : undefined}
      aria-disabled={phase === "sending" || undefined}
      disabled={disabled}
      className={styles.root({ className })}
      onClick={send}
    >
      <style href="send-flight" precedence="kolam">
        {sendFlightKeyframes}
      </style>
      <span
        ref={sheet}
        // The button names its own root, so the effect is marked on the sheet that folds.
        data-slot="send-flight"
        data-still={still ? "" : undefined}
        aria-hidden="true"
        className={styles.sheet()}
      />
      <span key={shown} className={styles.label()}>
        {phase === "sent" ? (
          <Icon name="check" />
        ) : phase === "failed" ? (
          <Icon name="rotate-ccw" />
        ) : (
          (icon ?? <Icon name="send" className="rtl:-scale-x-100" />)
        )}
        {shown}
      </span>
      <span className={styles.announced()} aria-live="polite">
        {phase === "sent" || phase === "failed" ? shown : ""}
      </span>
    </Button>
  );
}
