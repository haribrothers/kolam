"use client";

import { playOnScroll, type ScrollMove } from "@kolamui/motion/scroll";
import { type CSSProperties, useEffect, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scrollGrowPresets } from "./presets";
import { type ScrollGrowProps, scrollGrowStyles } from "./styles";

/** A title in two halves, as even as its words allow. */
function halves(title: string): string[] {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return [title.trim()];
  let best = 1;
  const lead = (cut: number) =>
    Math.abs(words.slice(0, cut).join(" ").length - words.slice(cut).join(" ").length);
  for (let cut = 1; cut < words.length; cut += 1) if (lead(cut) < lead(best)) best = cut;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

/** The four corners: the edges each sits on, and the point its arc is drawn round. */
const corners = [
  ["top", "left", "100% 100%"],
  ["top", "right", "0% 100%"],
  ["bottom", "left", "100% 0%"],
  ["bottom", "right", "0% 0%"],
] as const;

/**
 * A picture or video that pins and grows from a rounded card to the full width as the page
 * scrolls. Inside it the picture eases back from `zoom`, so it never looks stretched, and a title
 * over it parts or fades. Only `transform` and `opacity` change on the way. With reduced motion it
 * is at its full width from the start.
 */
export function ScrollGrow(props: ScrollGrowProps) {
  const {
    children,
    startWidth = 42,
    startRadius = 24,
    endRadius = 0,
    zoom = 1.35,
    distance = 1.2,
    hold = 0.35,
    title = "",
    titleMotion = "part",
    scrim = 0.45,
    ground = "background",
    className,
    ref,
    ...rest
  } = withPreset<ScrollGrowProps>(props, scrollGrowPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const media = useRef<HTMLDivElement | null>(null);
  const shade = useRef<HTMLSpanElement | null>(null);
  const words = useRef<HTMLParagraphElement | null>(null);
  const still = useStill(root);
  const small = Math.min(1, Math.max(0.1, startWidth / 100));
  const near = Math.max(1, zoom);
  // The corners are drawn once, at the larger size either end needs, and scaled from there: a
  // radius that changed on the frame itself would be painted anew every time.
  const drawn = Math.max(startRadius / small, endRadius);
  const length = Number((1 + Math.max(0.1, distance) + Math.max(0, hold)).toFixed(3));

  useEffect(() => {
    const [outer, box, inner] = [track.current, frame.current, media.current];
    if (!outer || !box || !inner) return;
    // At rest it only needs to know how tall the view is.
    if (still) return playOnScroll(outer, () => []);
    return playOnScroll(outer, ({ view, at }) => {
      const wide = outer.offsetWidth || 1;
      const from = at(0, 0);
      const to = at(view * Math.max(0.1, distance), 0);
      const share = (part: number) => from + (to - from) * part;
      const ramp = (start: Keyframe, end: Keyframe, a = 0, b = 1): Keyframe[] => [
        { offset: 0, ...start },
        { offset: share(a), ...start },
        { offset: share(b), ...end },
        { offset: 1, ...end },
      ];
      const moves: ScrollMove[] = [
        [box, ramp({ transform: `scale(${small})` }, { transform: "scale(1)" })],
        [inner, ramp({ transform: `scale(${near})` }, { transform: "scale(1)" })],
      ];
      const corner = (radius: number) => ({ transform: `scale(${(radius / drawn).toFixed(4)})` });
      for (const cover of box.querySelectorAll<HTMLElement>(":scope > [data-corner]"))
        moves.push([cover, ramp(corner(startRadius / small), corner(endRadius))]);
      // The words go first and the dark under them after, so they can be read for as long as they show.
      if (shade.current)
        moves.push([shade.current, ramp({ opacity: scrim }, { opacity: 0 }, 0.7, 1)]);
      const parts = [...(words.current?.children ?? [])] as HTMLElement[];
      for (const [half, part] of parts.entries()) {
        const parted = titleMotion === "part" && parts.length > 1;
        // As far as the frame's edge goes, so each half stays over the picture.
        const way = parted ? (half ? 1 : -1) * wide * (1 - small) * 0.3 : 0;
        const going = share(titleMotion === "part" ? 0.45 : 0.25);
        const gone = share(0.7);
        const halfway = (going - from) / (gone - from || 1);
        moves.push([
          part,
          [
            { offset: 0, opacity: 1, transform: "translateX(0px)" },
            { offset: from, opacity: 1, transform: "translateX(0px)" },
            { offset: going, opacity: 1, transform: `translateX(${(way * halfway).toFixed(1)}px)` },
            { offset: gone, opacity: 0, transform: `translateX(${way.toFixed(1)}px)` },
            { offset: 1, opacity: 0, transform: `translateX(${way.toFixed(1)}px)` },
          ],
        ]);
      }
      return moves;
    });
  }, [still, small, startRadius, endRadius, drawn, near, distance, title, titleMotion, scrim]);

  const page = ground === "background" ? "var(--background)" : tokenColor(ground);
  const styles = scrollGrowStyles({ still });
  const lines = title.trim() ? (titleMotion === "part" ? halves(title) : [title.trim()]) : [];
  // What the patch behind the words adds to the scrim: 4.5:1 for white on a white picture takes
  // 0.6 of the dark ground in all.
  const patch = Math.max(0, 1 - 0.4 / (1 - Math.min(0.9, scrim)));

  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="scroll-grow"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <div
        ref={track}
        className={styles.track()}
        style={{ "--grow-start": small * 100, "--grow-length": length } as CSSProperties}
      >
        <div className={styles.stage()}>
          <div ref={frame} className={styles.frame()}>
            <div className={styles.clip()} style={{ borderRadius: still ? endRadius : 0 }}>
              <div ref={media} className={styles.media()}>
                {children}
              </div>
              {lines.length > 0 ? (
                <span
                  ref={shade}
                  aria-hidden="true"
                  className={styles.scrim()}
                  style={{ opacity: scrim }}
                />
              ) : null}
            </div>
            {drawn > 0 && !still
              ? corners.map(([y, x, middle]) => (
                  <span
                    key={`${y} ${x}`}
                    aria-hidden="true"
                    data-corner=""
                    className={styles.corner()}
                    style={{
                      // A px past the edge, so no line of the picture shows round the corner.
                      [y]: -1,
                      [x]: -1,
                      width: drawn + 1,
                      transformOrigin: `${y} ${x}`,
                      transform: `scale(${startRadius / small / drawn})`,
                      background: `radial-gradient(circle at ${middle}, transparent ${drawn - 0.75}px, ${page} ${drawn}px)`,
                    }}
                  />
                ))
              : null}
          </div>
          {lines.length > 0 ? (
            <div className={styles.words()}>
              <p ref={words} className={styles.title()}>
                {lines.map((line, at) => (
                  <span key={line} className={styles.half()}>
                    <span
                      aria-hidden="true"
                      className={styles.patch()}
                      style={{ opacity: patch }}
                    />
                    {at > 0 ? ` ${line}` : line}
                  </span>
                ))}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
