"use client";

import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { offInContrast } from "../../system/plain";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenEase, tokenMs } from "../../system/spring-curve";
import { Card } from "../card";
import { edgeGlowPresets } from "./presets";
import { type EdgeGlowProps, edgeGlowArch, edgeGlowStyles } from "./styles";

/** The cards that share one light, and the one listener they share. */
const shared = new Set<HTMLElement>();
let waiting = 0;
let at: { x: number; y: number } | undefined;

/** Puts the light where the pointer is, in the card's own px, or takes it off. */
const shine = (card: HTMLElement, box: DOMRect, reach: number) => {
  if (!at) return card.style.setProperty("--k-on", "0");
  const [x, y] = [at.x - box.left, at.y - box.top];
  const off = Math.hypot(Math.max(0, -x, x - box.width), Math.max(0, -y, y - box.height));
  card.style.setProperty("--k-x", `${x.toFixed(1)}px`);
  card.style.setProperty("--k-y", `${y.toFixed(1)}px`);
  card.style.setProperty("--k-on", off < reach ? "1" : "0");
};
const spread = () => {
  waiting = 0;
  // Every card is measured before any is changed, so the page is laid out once.
  const boxes = [...shared].map((card) => [card, card.getBoundingClientRect()] as const);
  for (const [card, box] of boxes) shine(card, box, Number(card.dataset.reach));
};
const follow = (event: globalThis.PointerEvent) => {
  at = event.pointerType === "touch" ? undefined : { x: event.clientX, y: event.clientY };
  waiting ||= requestAnimationFrame(spread);
};
const gone = () => {
  at = undefined;
  waiting ||= requestAnimationFrame(spread);
};
const join = (card: HTMLElement) => {
  if (shared.size === 0) {
    window.addEventListener("pointermove", follow, { passive: true });
    document.documentElement.addEventListener("pointerleave", gone);
  }
  shared.add(card);
  return () => {
    shared.delete(card);
    if (shared.size > 0) return;
    window.removeEventListener("pointermove", follow);
    document.documentElement.removeEventListener("pointerleave", gone);
    cancelAnimationFrame(waiting);
    waiting = 0;
    at = undefined;
  };
};

/** Sends the ring of light out from a point on the page, as one card sees it. */
const ripple = (card: HTMLElement, x: number, y: number, far: number, own: boolean) => {
  const box = card.getBoundingClientRect();
  for (const ring of card.querySelectorAll<HTMLElement>(":scope > * > [data-pulse]")) {
    if (!own && ring.dataset.pulse === "surface") continue;
    if (typeof ring.animate !== "function") return;
    for (const animation of ring.getAnimations()) animation.cancel();
    ring.style.setProperty("--k-pulse", `${far * 2}px`);
    const place = `translate(${(x - box.left).toFixed(1)}px, ${(y - box.top).toFixed(1)}px)`;
    const most = ring.dataset.pulse === "surface" ? 0.3 : 1;
    ring.animate(
      [
        { transform: `${place} scale(0.02)`, opacity: most },
        { opacity: most, offset: 0.5 },
        { transform: `${place} scale(1)`, opacity: 0 },
      ],
      {
        duration: tokenMs(card, "--duration-trace", 1200),
        easing: tokenEase(card, "--ease-enter"),
      },
    );
  }
};

/**
 * A card whose border lights up nearest the pointer. With `group` on, cards share one light that
 * crosses all their borders as the pointer moves over the grid, and a click sends a ring of light
 * out across the card and along its neighbours' edges. `shape="svg"` follows an outline of your
 * own. With reduced motion the light stays at the top of the card and comes on at once; in high
 * contrast the card keeps its own border alone.
 */
export function EdgeGlow(props: EdgeGlowProps) {
  const {
    group = false,
    shape = "card",
    outline = edgeGlowArch.outline,
    viewBox = edgeGlowArch.viewBox,
    color = "accent",
    size = 240,
    thickness = 1.5,
    pulse = true,
    art,
    children,
    style,
    className,
    ref,
    onPointerEnter,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
    onClick,
    ...rest
  } = withPreset<EdgeGlowProps>(props, edgeGlowPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const seen = useOnScreen(own, 0.6);
  const [touch, setTouch] = useState(false);
  const [near, setNear] = useState({ pointer: false, focus: false });
  const styles = edgeGlowStyles();
  const svg = shape === "svg";
  const playing = !still && (near.pointer || near.focus || (touch && seen));

  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const media = matchMedia("(pointer: coarse)");
    const read = () => setTouch(media.matches);
    read();
    media.addEventListener?.("change", read);
    return () => media.removeEventListener?.("change", read);
  }, []);

  // One listener lights every card in the group.
  useEffect(() => {
    const card = own.current;
    if (!card || !group || still) return;
    return join(card);
  }, [group, still]);

  const set = (name: string, value: string | null) => own.current?.style.setProperty(name, value);
  /** Lights the card from the middle of its top, for the keyboard and for reduced motion. */
  const lightTop = (on: boolean) => {
    set("--k-x", null);
    set("--k-y", null);
    set("--k-on", on ? "1" : "0");
  };
  const move = (event: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    set("--k-x", `${(event.clientX - box.left).toFixed(1)}px`);
    set("--k-y", `${(event.clientY - box.top).toFixed(1)}px`);
    set("--k-on", "1");
  };
  const sendPulse = (event: MouseEvent<HTMLDivElement>) => {
    const card = event.currentTarget;
    if (!pulse || still) return;
    const box = card.getBoundingClientRect();
    // A click from the keyboard has no place of its own.
    const byKey = event.detail === 0;
    const x = byKey ? box.left + box.width / 2 : event.clientX;
    const y = byKey ? box.top + box.height / 2 : event.clientY;
    const far = Math.hypot(box.width, box.height) * 1.15;
    for (const one of group ? shared : [card]) ripple(one, x, y, far, one === card);
  };

  const lines = (glowing: boolean) => (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      preserveAspectRatio="none"
      className={glowing ? styles.glowing({ className: offInContrast }) : styles.outline()}
    >
      <path
        d={outline}
        vectorEffect="non-scaling-stroke"
        style={
          glowing
            ? { strokeWidth: thickness }
            : {
                fill: "var(--card-bg, var(--surface))",
                stroke: "var(--card-border-color, var(--border-color-surface, var(--border)))",
                strokeWidth: "var(--card-border-width, var(--border-width-surface, 1px))",
              }
        }
      />
    </svg>
  );
  return (
    <Card
      {...rest}
      ref={shareRef(own, ref)}
      data-card="edge-glow"
      data-shape={shape}
      data-group={group ? "" : undefined}
      data-reach={size}
      data-playing={playing ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--k-glow": tokenColor(color),
          "--k-size": `${size}px`,
          "--k-thick": `${thickness}px`,
          // The outline carries the surface and the border instead of the card's box.
          ...(svg
            ? {
                backgroundColor: "transparent",
                borderColor: "transparent",
                boxShadow: "none",
                backdropFilter: "none",
              }
            : undefined),
          ...style,
        } as CSSProperties
      }
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "touch") return;
        setNear((now) => ({ ...now, pointer: true }));
        if (still) lightTop(true);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!still && !group && event.pointerType !== "touch") move(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setNear((now) => ({ ...now, pointer: false }));
        if (!group || still) lightTop(near.focus);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (!event.target.matches(":focus-visible")) return;
        setNear((now) => ({ ...now, focus: true }));
        lightTop(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setNear((now) => ({ ...now, focus: false }));
        if (near.focus) lightTop(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        sendPulse(event);
      }}
    >
      {svg ? lines(false) : null}
      {art ? (
        <div aria-hidden="true" data-slot="edge-glow-art" className={styles.art()}>
          {art}
        </div>
      ) : null}
      {children}
      {svg ? (
        lines(true)
      ) : (
        <>
          {["", styles.bloom()].map((kind) => (
            <div
              key={kind}
              aria-hidden="true"
              className={styles.ring({ className: [kind, offInContrast] })}
              // Over the border itself, which lies outside the box children are placed in.
              style={{
                inset: "calc(-1 * var(--card-border-width, var(--border-width-surface, 1px)))",
              }}
            >
              <div className={styles.light()} />
              {kind || !pulse ? null : <span data-pulse="edge" className={styles.pulse()} />}
            </div>
          ))}
          {pulse ? (
            <div aria-hidden="true" className={styles.surface({ className: offInContrast })}>
              <span data-pulse="surface" className={styles.pulse()} />
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}
