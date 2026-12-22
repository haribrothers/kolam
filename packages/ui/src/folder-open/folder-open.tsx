"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { moveCard } from "../../system/card-moves";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenMs } from "../../system/spring-curve";
import { Card } from "../card";
import { folderOpenPresets } from "./presets";
import { type FolderOpenProps, folderOpenKeyframes, folderOpenStyles } from "./styles";

const folderSprings = { gentle: [260, 30], snappy: [500, 32], bouncy: [400, 18] } as const;
/** The most papers that come out. */
const most = 5;

/**
 * A folder that opens to show its papers: its front leans out and up to five papers fan out above
 * it, or float up and hang in a row. It opens on hover and focus, and a click or Enter keeps it
 * open. The arrow keys move between the papers, Enter chooses one and Escape closes the folder.
 * With reduced motion it is open or closed at once.
 */
export function FolderOpen(props: FolderOpenProps) {
  const {
    items,
    label,
    style = "fan",
    spread = 48,
    color = "accent",
    spring = "bouncy",
    onSelect,
    open,
    defaultOpen = false,
    onOpenChange,
    className,
    ref,
    ...rest
  } = withPreset<FolderOpenProps>(props, folderOpenPresets);
  const papers = items.slice(0, most);
  const count = papers.length;
  const own = useRef<HTMLDivElement | null>(null);
  const front = useRef<HTMLButtonElement | null>(null);
  const boxes = useRef<(HTMLLIElement | null)[]>([]);
  const list = useId();
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = folderOpenStyles();
  const [kept, setKept] = useState(defaultOpen);
  const [near, setNear] = useState({ pointer: false, focus: false });
  const [raised, setRaised] = useState<number | null>(null);
  const isOpen = open ?? (kept || near.pointer || near.focus);
  const told = useRef(isOpen);

  useEffect(() => {
    if (told.current === isOpen) return;
    told.current = isOpen;
    if (!isOpen) setRaised(null);
    if (open === undefined) onOpenChange?.(isOpen);
  });

  /** Where a paper lies. */
  const placeOf = (index: number): string => {
    // From -1 for the first paper to 1 for the last.
    const along = count > 1 ? (index / (count - 1)) * 2 - 1 : 0;
    const side = own.current && getComputedStyle(own.current).direction === "rtl" ? -1 : 1;
    if (!isOpen)
      return `translate(${(side * along * 10).toFixed(1)}px, ${(-10 - (index % 2) * 5).toFixed(1)}px) rotate(${(side * along * 2.5).toFixed(1)}deg)`;
    const up = raised === index;
    const aside = raised === null || up ? 0 : Math.sign(index - raised) * 12;
    const width = own.current?.clientWidth ?? 480;
    if (style === "float") {
      const step = Math.min(108, (width - 96) / Math.max(1, count - 1));
      const x = along * (step * (count - 1)) * 0.5;
      const y = -142 + (index % 2) * 10 - (up ? 8 : 0);
      return `translate(${(side * x).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(side * along * (up ? 0 : 3)).toFixed(1)}deg) scale(${up ? 1.06 : 1})`;
    }
    const turn = (along * spread) / 2;
    const angle = (turn * Math.PI) / 180;
    const reach = Math.min(
      230,
      (width / 2 - 56) / Math.max(0.2, Math.sin((spread * Math.PI) / 360)),
    );
    const x = Math.sin(angle) * reach + aside;
    const y = -88 - (Math.cos(angle) - Math.cos((spread * Math.PI) / 360)) * reach * 0.8;
    return `translate(${(side * x).toFixed(1)}px, ${(y - (up ? 26 : 0)).toFixed(1)}px) rotate(${(side * turn * (up ? 0.4 : 1)).toFixed(1)}deg) scale(${up ? 1.06 : 1})`;
  };

  const was = useRef<boolean | undefined>(undefined);
  useLayoutEffect(() => {
    const opened = was.current !== undefined && was.current !== isOpen;
    const first = was.current === undefined;
    was.current = isOpen;
    const curve = springCurve(
      readSpringToken(own.current, `--spring-${spring}`, folderSprings[spring]),
    );
    const gap = opened ? tokenMs(own.current, "--stagger", 40) * 0.8 : 0;
    boxes.current.slice(0, count).forEach((box, index) => {
      if (!box) return;
      const to = placeOf(index);
      if (first || still) {
        for (const animation of box.getAnimations?.() ?? []) animation.cancel();
        box.style.transform = to;
      } else moveCard(box, to, { ...curve, delay: (isOpen ? index : count - 1 - index) * gap });
    });
    front.current?.style.setProperty("transition-duration", `${curve.duration}ms`);
    front.current?.style.setProperty("transition-timing-function", curve.easing);
  }, [isOpen, raised, style, spread, spring, count, still]);

  const close = () => {
    setKept(false);
    setNear({ pointer: false, focus: false });
    if (open !== undefined) onOpenChange?.(false);
  };
  const keyed = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      front.current?.focus();
      close();
      return;
    }
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    const edge = { Home: 0, End: count - 1 }[event.key];
    if ((step === undefined && edge === undefined) || count === 0) return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const by = rtl && /Left|Right/.test(event.key) ? -(step ?? 0) : (step ?? 0);
    const at = boxes.current.findIndex((box) => box?.contains(document.activeElement));
    const next = edge ?? (at < 0 ? (by > 0 ? 0 : count - 1) : (at + by + count) % count);
    // From the folder itself the keys open it first, so the paper can take focus.
    setNear((now) => ({ ...now, focus: true }));
    if (open !== undefined && !isOpen) onOpenChange?.(true);
    requestAnimationFrame(() => boxes.current[next]?.querySelector("button")?.focus());
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the folder and its papers are the buttons inside
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="folder-open"
      data-open={isOpen ? "" : undefined}
      data-hanging={isOpen && style === "float" && onScreen ? "" : undefined}
      data-still={still ? "" : undefined}
      onKeyDown={keyed}
      onPointerLeave={() => setNear((now) => ({ ...now, pointer: false }))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setNear((now) => ({ ...now, focus: false }));
          setRaised(null);
        }
      }}
      className={styles.root({ className })}
      style={
        {
          "--k-tint": tokenColor(color),
          "--k-back": "color-mix(in oklab, var(--k-tint) 34%, var(--card-bg, var(--surface)))",
          "--k-front": "color-mix(in oklab, var(--k-tint) 18%, var(--card-bg, var(--surface)))",
          "--k-edge":
            "color-mix(in oklab, var(--k-tint) 40%, var(--card-border-color, var(--border-color-surface, var(--border))))",
        } as CSSProperties
      }
    >
      <style href="kolam-folder-open" precedence="default">
        {folderOpenKeyframes}
      </style>
      <div
        className={styles.folder()}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setNear((now) => ({ ...now, pointer: true }));
        }}
      >
        <div aria-hidden="true" className={styles.back()} />
        <ul id={list} aria-label={`Papers in ${label}`} inert={!isOpen} className={styles.papers()}>
          {papers.map((paper, index) => (
            <li
              key={paper.id}
              ref={(node) => {
                boxes.current[index] = node;
              }}
              className={styles.paper()}
              style={{ zIndex: raised === index ? most + 1 : index + 1 }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch") setRaised(index);
              }}
              onPointerLeave={() => setRaised(null)}
              onFocus={() => setRaised(index)}
            >
              <div
                className={styles.sway()}
                style={{ animationDelay: `calc(var(--duration-loop) * ${-index * 0.7})` }}
              >
                <Card
                  render={
                    <button
                      type="button"
                      // One Tab stop: the arrow keys go from paper to paper.
                      tabIndex={-1}
                      onClick={() => onSelect?.(paper)}
                    />
                  }
                  className={styles.sheet()}
                >
                  {paper.content}
                  <span className={styles.title()}>{paper.title}</span>
                  {paper.text ? <span className={styles.text()}>{paper.text}</span> : null}
                </Card>
              </div>
            </li>
          ))}
        </ul>
        <button
          ref={front}
          type="button"
          aria-expanded={isOpen}
          aria-controls={list}
          className={styles.front()}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible"))
              setNear((now) => ({ ...now, focus: true }));
          }}
          onClick={() => {
            if (open !== undefined) onOpenChange?.(!open);
            else if (kept) close();
            else setKept(true);
          }}
        >
          <span aria-hidden="true" className={styles.sheen()} />
          <span className={styles.name()}>{label}</span>
          <span className={styles.count()}>
            {items.length} {items.length === 1 ? "paper" : "papers"}
          </span>
        </button>
      </div>
    </div>
  );
}
