"use client";

import { playOnScroll, type ScrollMove, scrollerOf } from "@kolamui/motion/scroll";
import { Children, type FocusEvent, useEffect, useRef } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scrollCardsPresets } from "./presets";
import { type ScrollCardsProps, scrollCardsStyles } from "./styles";

/**
 * Cards that pin one over another while the page scrolls. A covered card settles back into the
 * pile by `scale`, `dim`, `blur` and `tilt`; the last one holds for a moment, then the whole pile
 * scrolls away together. With reduced motion it is a plain list.
 */
export function ScrollCards(props: ScrollCardsProps) {
  const {
    children,
    offset = 12,
    scale = 0.96,
    dim = 0.15,
    blur = 0,
    tilt = 0,
    radius = 20,
    distance = 40,
    top = 12,
    className,
    style,
    ref,
    ...rest
  } = withPreset<ScrollCardsProps>(props, scrollCardsPresets);
  const root = useRef<HTMLOListElement | null>(null);
  const still = useStill(root);
  const cards = Children.toArray(children);
  const count = cards.length;
  /** Where each card stands on the track before it pins, and the line in the view it pins at. */
  const stands = useRef<{ y: number; line: number }[]>([]);

  useEffect(() => {
    const track = root.current;
    if (!track || still) return;
    return playOnScroll(track, ({ view, at }) => {
      const places = [...track.children].slice(0, count) as HTMLElement[];
      const heights = places.map((place) => place.offsetHeight);
      const tallest = Math.max(0, ...heights);
      let y = 0;
      stands.current = heights.map((height, card) => {
        // A short card keeps a tall one's room under it, so all of them let go at the same time.
        track.style.setProperty(`--pile-short-${card}`, `${tallest - height}px`);
        const stand = { y, line: (view * top) / 100 + card * offset };
        y += height + distance;
        return stand;
      });
      return places.flatMap((place, card): ScrollMove[] => {
        const inner = place.firstElementChild as HTMLElement | null;
        const shade = inner?.lastElementChild as HTMLElement | null;
        if (!inner || !shade || card === count - 1) return [];
        const look = (covered: number): Keyframe => ({
          transform: `scale(${Number((scale ** covered).toFixed(4))}) rotate(${(card % 2 ? -1 : 1) * tilt * Math.min(covered, 1)}deg)`,
          ...(blur ? { filter: `blur(${blur * covered}px)` } : undefined),
        });
        const dark = (covered: number): Keyframe => ({
          opacity: Number((1 - (1 - dim) ** covered).toFixed(4)),
        });
        const moves: Keyframe[] = [{ offset: 0, ...look(0) }];
        const shades: Keyframe[] = [{ offset: 0, ...dark(0) }];
        const under = (stands.current[card]?.line ?? 0) + (heights[card] ?? 0);
        let last = 0;
        for (let next = card + 1; next < count; next += 1) {
          const stand = stands.current[next];
          if (!stand) break;
          // From where the next card touches this one to where that one pins.
          const covered = next - card;
          const from = Math.max(last, at(stand.y, Math.max(under, stand.line + 1)));
          const to = Math.max(from, at(stand.y, stand.line));
          last = to;
          moves.push({ offset: from, ...look(covered - 1) }, { offset: to, ...look(covered) });
          shades.push({ offset: from, ...dark(covered - 1) }, { offset: to, ...dark(covered) });
        }
        const most = count - 1 - card;
        moves.push({ offset: 1, ...look(most) });
        shades.push({ offset: 1, ...dark(most) });
        return [
          [inner, moves],
          [shade, shades],
        ];
      });
    });
  }, [still, count, offset, scale, dim, blur, tilt, distance, top]);

  /** Focus in a card that others cover brings that card back to the front. */
  const uncover = (event: FocusEvent, card: number) => {
    const [track, stand, next] = [root.current, stands.current[card], stands.current[card + 1]];
    if (still || !track || !stand || !next) return;
    const scroller = scrollerOf(track);
    const paged = scroller.contains(document.body);
    const from =
      track.getBoundingClientRect().top - (paged ? 0 : scroller.getBoundingClientRect().top);
    // Still clear of the next card: nothing to do.
    if (from + next.y > stand.line + (event.currentTarget as HTMLElement).offsetHeight) return;
    scroller.scrollBy({ top: from + stand.y - stand.line, behavior: "instant" });
  };

  const styles = scrollCardsStyles({ still });

  return (
    <ol
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="scroll-cards"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={{ ...(still ? { gap: distance } : undefined), ...style }}
    >
      {cards.map((card, at) => {
        /** The room under a card, which ends the pin of every card at once. */
        const under = (one: number) =>
          `(${(count - 1 - one) * offset}px + var(--pile-short-${one}, 0px))`;
        return (
          <li
            key={at}
            className={styles.place()}
            onFocus={(event) => uncover(event, at)}
            style={
              still
                ? undefined
                : {
                    top: `calc(var(--pile-view) * ${top / 100} + ${at * offset}px)`,
                    marginBottom: `calc${under(at)}`,
                    // That room is taken back, so the next card follows at its own distance.
                    marginTop: at > 0 ? `calc(${distance}px - ${under(at - 1)})` : undefined,
                  }
            }
          >
            <div className={styles.card()} style={{ borderRadius: radius }}>
              {card}
              <span aria-hidden="true" className={styles.shade()} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
