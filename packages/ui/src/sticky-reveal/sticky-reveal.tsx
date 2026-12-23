"use client";

import { playOnScroll, scrollerOf } from "@kolamui/motion/scroll";
import { useEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { stickyRevealPresets } from "./presets";
import { type StickyRevealProps, type StickyRevealStep, stickyRevealStyles } from "./styles";

/** A step's picture, or what stands in for it. */
function Media({ step }: { step: StickyRevealStep }) {
  if (step.media !== undefined) return step.media;
  return step.src ? <img src={step.src} alt={step.alt ?? ""} decoding="async" /> : null;
}

/**
 * Steps that scroll past a pinned picture, which changes to match the step in the middle of the
 * view. That step is at full strength and the others are quieter. Under 1024 px nothing is pinned
 * and each step has its own picture above it. With reduced motion the picture changes at once.
 */
export function StickyReveal(props: StickyRevealProps) {
  const {
    steps,
    effect = "fade",
    side = "end",
    aspect = "portrait",
    radius = 16,
    numbers = false,
    onChange,
    className,
    ref,
    ...rest
  } = withPreset<StickyRevealProps>(props, stickyRevealPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLOListElement | null>(null);
  const still = useStill(root);
  const [current, setCurrent] = useState(0);
  const said = useRef({ step: 0, onChange });
  said.current.onChange = onChange;
  const count = steps.length;

  // Tells the styles how tall the view is: the window, or a box with its own scrolling.
  useEffect(() => (root.current ? playOnScroll(root.current, () => []) : undefined), []);

  useEffect(() => {
    const node = list.current;
    if (!node || typeof IntersectionObserver !== "function" || count === 0) return;
    const scroller = scrollerOf(node);
    const items = [...node.children];
    // The steps touch, so the line across the middle of the view is always in one of them.
    const middle = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          const step = items.indexOf(target);
          if (!isIntersecting || step < 0 || step === said.current.step) continue;
          said.current.step = step;
          setCurrent(step);
          said.current.onChange?.(step);
        }
      },
      {
        root: scroller === document.scrollingElement ? null : scroller,
        rootMargin: "-50% 0px -50% 0px",
      },
    );
    for (const item of items) middle.observe(item);
    return () => middle.disconnect();
  }, [count]);

  const now = Math.min(current, count - 1);
  const styles = stickyRevealStyles({ effect, side, aspect, still });

  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="sticky-reveal"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <ol ref={list} className={styles.steps()}>
        {steps.map((step, at) => (
          <li
            key={`${at} ${step.title}`}
            data-current={at === now ? "" : undefined}
            className={styles.step()}
          >
            <div className={styles.own()} style={{ borderRadius: radius }}>
              <Media step={step} />
            </div>
            <div className={styles.words({ current: at === now })}>
              {numbers ? (
                <span aria-hidden="true" className={styles.number()}>
                  {String(at + 1).padStart(2, "0")}
                </span>
              ) : null}
              <p className={styles.title()}>{step.title}</p>
              {step.text ? <p className={styles.text()}>{step.text}</p> : null}
            </div>
          </li>
        ))}
      </ol>
      <div className={styles.side()}>
        <div className={styles.pinned()}>
          <div className={styles.frame()} style={{ borderRadius: radius }}>
            {steps.map((step, at) => {
              const place = at === now ? "now" : at < now ? "before" : "after";
              return (
                <div
                  key={`${at} ${step.title}`}
                  data-place={place}
                  aria-hidden={place === "now" ? undefined : true}
                  inert={place !== "now"}
                  className={styles.layer({ place })}
                >
                  <div className={styles.inner({ place })}>
                    <Media step={step} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
