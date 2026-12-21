"use client";

import { type MouseEvent, useImperativeHandle, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { tokenEase, tokenMs } from "../../system/spring-curve";
import { dismissEffectPresets } from "./presets";
import { type DismissEffectProps, dismissEffectStyles } from "./styles";

/** Waits for every animation, or at once where there are none (an old browser, or a test). */
const allEnded = (runs: (Animation | undefined)[]) =>
  Promise.all(runs.map((run) => run?.finished.catch(() => {}))).then(() => {});

/** A copy of the item to tear, cut or crumple, hidden from screen readers and from Tab. */
function copyOf(item: HTMLElement, layer: HTMLElement, clip: string): HTMLElement {
  const piece = document.createElement("div");
  const copy = item.cloneNode(true) as HTMLElement;
  for (const named of copy.querySelectorAll("[id]")) named.removeAttribute("id");
  copy.style.visibility = "visible";
  piece.append(copy);
  piece.setAttribute("aria-hidden", "true");
  piece.inert = true;
  piece.style.cssText = `position:absolute;inset:0;clip-path:${clip};will-change:transform,opacity;backface-visibility:hidden`;
  layer.append(piece);
  return piece;
}

/** A gently random number between -1 and 1, the same each time for the same seed. */
const wobble = (seed: number) => Math.sin(seed * 12.9898 + 4.1) * 0.5 + Math.sin(seed * 3.7) * 0.5;

/**
 * Cuts the item into upright strips. At once the cuts open: the strips spread apart and step up
 * and down by turns, so the shred reads from the first frames. Then, from the middle out, each
 * strip drops and tumbles away.
 */
function shred(item: HTMLElement, layer: HTMLElement, strips: number) {
  const fall = tokenMs(layer, "--duration-slower", 480) * 1.4;
  const stagger = tokenMs(layer, "--stagger", 40);
  const enter = tokenEase(layer, "--ease-enter");
  const exit = tokenEase(layer, "--ease-exit");
  const height = item.offsetHeight || 200;
  const middle = (strips - 1) / 2;
  return Array.from({ length: strips }, (_, at) => {
    const from = (at / strips) * 100;
    const to = ((at + 1) / strips) * 100;
    const piece = copyOf(item, layer, `inset(0 ${100 - to}% 0 ${from}%)`);
    const turn = wobble(at) * 14;
    const spread = (at - middle) * 3;
    const step = (at % 2 === 0 ? 1 : -1) * height * 0.05;
    return piece.animate(
      [
        { transform: "translate3d(0,0,0) rotateX(0) rotateZ(0)", opacity: 1, easing: enter },
        // The cut: the strips part and step, each a little turned.
        {
          transform: `translate3d(${spread}px,${step}px,0) rotateX(0) rotateZ(${turn * 0.25}deg)`,
          opacity: 1,
          offset: 0.22,
          easing: exit,
        },
        {
          transform: `translate3d(${spread * 2 + wobble(at + 9) * 24}px,${height * 1.15}px,-40px) rotateX(${50 + wobble(at + 3) * 25}deg) rotateZ(${turn}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: fall,
        delay: Math.abs(at - middle) * stagger,
        easing: "linear",
        fill: "forwards",
      },
    );
  });
}

/** Twelve corners round the item's edge, then the crinkled ball they gather into. */
const edge = [
  [0, 0],
  [33, 0],
  [66, 0],
  [100, 0],
  [100, 33],
  [100, 66],
  [100, 100],
  [66, 100],
  [33, 100],
  [0, 100],
  [0, 66],
  [0, 33],
] as const;
const ball = edge.map((_, at) => {
  const angle = (at / edge.length) * Math.PI * 2 - Math.PI * 0.75;
  const reach = 15 + ((at * 7) % 5) * 2.4;
  return [50 + Math.cos(angle) * reach, 50 + Math.sin(angle) * reach * 1.25];
});
const polygon = (points: readonly (readonly number[])[]) =>
  `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(",")})`;

/** Balls the item up into a crinkled wad, then tosses it down and away. */
function crumple(item: HTMLElement, layer: HTMLElement) {
  const slow = tokenMs(layer, "--duration-slower", 480);
  const enter = tokenEase(layer, "--ease-enter");
  const height = item.offsetHeight || 200;
  const piece = copyOf(item, layer, polygon(edge));
  const crush = piece.animate(
    [
      { clipPath: polygon(edge), transform: "scale(1) rotate(0)", easing: enter },
      // The first squeeze comes at once: the edges buckle in and the sheet turns.
      {
        clipPath: polygon(
          edge.map(([x, y], at) => [
            x * 0.78 + 11 + wobble(at) * 5,
            y * 0.78 + 11 + wobble(at + 5) * 5,
          ]),
        ),
        transform: "scale(.8) rotate(-7deg)",
        offset: 0.3,
        easing: tokenEase(layer, "--ease-in-out"),
      },
      { clipPath: polygon(ball), transform: "scale(.42) rotate(24deg)" },
    ],
    { duration: slow, easing: "linear", fill: "forwards" },
  );
  const toss = piece.animate(
    [
      { translate: "0 0", opacity: 1 },
      { translate: `${height * 0.2}px ${-height * 0.12}px`, opacity: 1, offset: 0.3 },
      { translate: `${height * 0.55}px ${height * 0.9}px`, opacity: 0 },
    ],
    { duration: slow, delay: slow * 0.85, easing: "cubic-bezier(.3,0,.8,.6)", fill: "both" },
  );
  return [crush, toss];
}

/** A ragged line down the middle of the item, from top to bottom, in percent. */
const rip = Array.from({ length: 9 }, (_, at) => [48 + wobble(at + 2) * 5, (at / 8) * 100]);

/** Tears the item in two along a ragged line; each half swings out and falls its own way. */
function tear(item: HTMLElement, layer: HTMLElement) {
  const slow = tokenMs(layer, "--duration-slower", 480);
  const enter = tokenEase(layer, "--ease-enter");
  const exit = tokenEase(layer, "--ease-exit");
  const height = item.offsetHeight || 200;
  const halves = [
    copyOf(item, layer, polygon([[0, 0], ...rip, [0, 100]])),
    copyOf(item, layer, polygon([...rip, [100, 100], [100, 0]].reverse())),
  ];
  return halves.map((half, side) => {
    const sign = side === 0 ? -1 : 1;
    half.style.transformOrigin = side === 0 ? "0 100%" : "100% 100%";
    return half.animate(
      [
        { transform: "translate3d(0,0,0) rotateZ(0) rotateY(0)", opacity: 1, easing: enter },
        // The rip opens at once: the halves pull apart and turn out from the bottom corners.
        {
          transform: `translate3d(${sign * 16}px,-3px,0) rotateZ(${sign * 6}deg) rotateY(0)`,
          opacity: 1,
          offset: 0.2,
          easing: exit,
        },
        {
          transform: `translate3d(${sign * 56}px,${height * 1.05}px,0) rotateZ(${sign * 22}deg) rotateY(${sign * -35}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: slow * 1.5,
        delay: side * 40,
        easing: "linear",
        fill: "forwards",
      },
    );
  });
}

/**
 * Wraps an item, such as a card, and dismisses it with a flourish when a button inside it marked
 * `data-dismiss` is pressed (or `ref.dismiss()` is called): it shreds into strips that fall away,
 * balls up like paper, or tears in two. The item leaves the tab order as its exit starts; once it
 * has gone the gap closes and `onDismissed` runs, once. With reduced motion it fades out.
 */
export function DismissEffect(props: DismissEffectProps) {
  const {
    style = "shred",
    strips: asked = 8,
    collapse = true,
    onDismissed,
    className,
    children,
    onClick,
    ref,
    ...rest
  } = withPreset(props, dismissEffectPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const item = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(false);
  const strips = Math.round(Math.min(16, Math.max(4, asked)));

  const dismiss = async () => {
    const box = root.current;
    const own = item.current;
    const pieces = layer.current;
    if (started.current || !box || !own || !pieces) return;
    started.current = true;
    // Out of the tab order and the accessibility tree from the start of its exit.
    own.inert = true;
    own.setAttribute("aria-hidden", "true");
    const animates = typeof own.animate === "function";
    const fast = tokenMs(box, "--duration-fast", 120);
    if (still || !animates) {
      if (animates)
        await allEnded([
          own.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fast, fill: "forwards" }),
        ]);
    } else {
      setLeaving(true);
      await allEnded(
        style === "crumple"
          ? crumple(own, pieces)
          : style === "tear"
            ? tear(own, pieces)
            : shred(own, pieces, strips),
      );
    }
    pieces.replaceChildren();
    if (collapse && animates && !still) {
      const height = box.offsetHeight;
      await allEnded([
        box.animate(
          [
            { height: `${height}px`, opacity: 1 },
            { height: "0px", opacity: 0 },
          ],
          {
            duration: tokenMs(box, "--duration-base", 200),
            easing: tokenEase(box, "--ease-standard"),
            fill: "forwards",
          },
        ),
      ]);
    }
    if (collapse) box.hidden = true;
    onDismissed?.();
  };

  useImperativeHandle(ref, () => ({ dismiss }));

  const clicked = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    const trigger = (event.target as Element).closest("[data-dismiss]");
    if (trigger && event.currentTarget.contains(trigger) && !trigger.matches(":disabled"))
      dismiss();
  };

  const styles = dismissEffectStyles();
  return (
    // The press is heard here, from the button inside that is marked data-dismiss.
    // biome-ignore lint/a11y/noStaticElementInteractions: the button inside is what is pressed.
    // biome-ignore lint/a11y/useKeyWithClickEvents: a button's own Enter and Space are clicks.
    <div
      {...rest}
      ref={root}
      data-slot="dismiss-effect"
      data-still={still ? "" : undefined}
      data-style={style}
      data-leaving={leaving ? "" : undefined}
      className={styles.root({ className })}
      onClick={clicked}
    >
      <div ref={item} data-leaving={leaving ? "" : undefined} className={styles.item()}>
        {children}
      </div>
      <div ref={layer} aria-hidden="true" className={styles.pieces()} />
    </div>
  );
}
