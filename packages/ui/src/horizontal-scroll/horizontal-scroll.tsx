"use client";

import { playOnScroll, type ScrollMove, scrollerOf } from "@kolamui/motion/scroll";
import {
  Children,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { horizontalScrollPresets } from "./presets";
import { type HorizontalScrollProps, horizontalScrollStyles } from "./styles";

/**
 * A row of panels that pins and moves sideways while the page scrolls down, and lets go exactly at
 * its last panel. It is a scroll region of its own too: arrow keys move it by a panel, and focus
 * in a panel out of view brings that panel in. With reduced motion it is a plain vertical list.
 */
export function HorizontalScroll(props: HorizontalScrollProps) {
  const {
    children,
    label = "Panels",
    gap = 24,
    panelWidth = 68,
    recede = 0,
    progress = true,
    pace = 1,
    className,
    ref,
    ...rest
  } = withPreset<HorizontalScrollProps>(props, horizontalScrollPresets);
  const root = useRef<HTMLElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const row = useRef<HTMLUListElement | null>(null);
  const line = useRef<HTMLSpanElement | null>(null);
  const still = useStill(root);
  const panels = Children.toArray(children);
  const count = panels.length;
  const scrolled = Math.max(0.1, pace);

  /** How far the row moves in all, and how far apart its panels are, in px. */
  const measure = () => {
    const wide = (row.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0;
    const view = stage.current?.offsetWidth ?? 0;
    const step = wide + gap;
    return { wide, view, step, travel: Math.max(0, step * count + gap - view) };
  };
  const measured = useRef(measure);
  measured.current = measure;

  useEffect(() => {
    if (!track.current || still) return;
    return playOnScroll(track.current, ({ view: tall, track: height, at }) => {
      const { travel, wide, view, step } = measured.current();
      const [from, to] = [at(0, 0), at(height, tall)];
      const moves: ScrollMove[] = [];
      const ramp = (start: Keyframe, end: Keyframe): Keyframe[] => [
        { offset: 0, ...start },
        { offset: from, ...start },
        { offset: Math.max(from, to), ...end },
        { offset: 1, ...end },
      ];
      if (row.current)
        moves.push([
          row.current,
          ramp(
            { transform: "translate3d(0px,0,0)" },
            { transform: `translate3d(calc(var(--row-way) * ${travel}px),0,0)` },
          ),
        ]);
      if (line.current)
        moves.push([
          line.current,
          ramp({ transform: "translateX(var(--line-from))" }, { transform: "translateX(0%)" }),
        ]);
      if (recede > 0 && travel > 0)
        for (const [panel, item] of [...(row.current?.children ?? [])].entries()) {
          const inner = item.firstElementChild;
          if (!(inner instanceof HTMLElement)) continue;
          // Full size with its middle in the middle of the view, smallest a whole view away.
          const middle = gap + panel * step + wide / 2 - view / 2;
          const away = (view + wide) / 2;
          const size = (moved: number) => 1 - recede * Math.min(1, Math.abs(moved - middle) / away);
          const share = (moved: number) => from + (to - from) * (moved / travel);
          const stops = [0, middle - away, middle, middle + away, travel]
            .map((moved) => Math.min(travel, Math.max(0, moved)))
            .sort((one, other) => one - other);
          const frames = stops.map((moved) => ({
            offset: share(moved),
            transform: `scale(${size(moved).toFixed(4)})`,
          }));
          moves.push([
            inner,
            [
              { offset: 0, transform: `scale(${size(0).toFixed(4)})` },
              ...frames,
              { offset: 1, transform: `scale(${size(travel).toFixed(4)})` },
            ],
          ]);
        }
      return moves;
    });
  }, [still, count, gap, panelWidth, recede, progress, scrolled]);

  /** How far the row has moved, and what to scroll by so it has moved `moved` px. */
  const place = () => {
    const node = track.current;
    if (!node) return;
    const scroller = scrollerOf(node);
    const edge = scroller.contains(document.body) ? 0 : scroller.getBoundingClientRect().top;
    const past = edge - node.getBoundingClientRect().top;
    return {
      now: past / scrolled,
      to: (moved: number, behavior: ScrollBehavior) =>
        scroller.scrollBy({ top: moved * scrolled - past, behavior }),
    };
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Keys pressed in a panel's own controls, such as a field, are theirs.
    if (still || event.target !== event.currentTarget) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const { step, travel } = measure();
    const at = place();
    if (!at) return;
    const ways: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    };
    const way = ways[event.key];
    const now = Math.min(travel, Math.max(0, at.now));
    // To the next panel's start, or the last one's when it is between two.
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? travel
          : way === 1
            ? (Math.floor(now / step + 0.02) + 1) * step
            : way === -1
              ? (Math.ceil(now / step - 0.02) - 1) * step
              : undefined;
    if (next === undefined) return;
    event.preventDefault();
    at.to(Math.min(travel, Math.max(0, next)), "smooth");
  };

  const onFocus = (event: FocusEvent, panel: number) => {
    const view = stage.current?.getBoundingClientRect();
    if (still || !view) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (box.left >= view.left - 1 && box.right <= view.right + 1) return;
    const { step, travel, view: wide, wide: own } = measure();
    // In the middle of the view, or as near to it as the ends allow.
    const middle = panel * step + gap + own / 2 - wide / 2;
    place()?.to(Math.min(travel, Math.max(0, middle)), "instant");
  };

  const styles = horizontalScrollStyles({ still });

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      data-slot="horizontal-scroll"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <div
        ref={track}
        className={styles.track()}
        style={
          {
            "--row-gap": `${gap}px`,
            "--row-share": Math.min(100, Math.max(10, panelWidth)),
            "--row-count": count,
            "--row-pace": scrolled,
          } as CSSProperties
        }
      >
        <div
          ref={stage}
          {...(still
            ? undefined
            : {
                tabIndex: 0,
                role: "group",
                "aria-label": `${label}, use the arrow keys`,
                onKeyDown,
              })}
          className={styles.stage()}
        >
          <ul ref={row} className={styles.row()}>
            {panels.map((panel, at) => (
              <li key={at} className={styles.panel()} onFocus={(event) => onFocus(event, at)}>
                <div>{panel}</div>
              </li>
            ))}
          </ul>
          {progress && !still ? (
            <span aria-hidden="true" className={styles.line()}>
              <span ref={line} className={styles.fill()} />
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
