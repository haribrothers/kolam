"use client";

import {
  Children,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "../button";
import { type CarouselProps, carouselStyles } from "./styles";

/** How long scrolling must be still before a swipe counts as landed on a slide. */
const SETTLE_AFTER = 120;

function ChevronIcon({
  direction,
  className,
}: {
  direction: "previous" | "next";
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={direction === "previous" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6.5" y="5" width="3.5" height="14" rx="1" />
      <rect x="14" y="5" width="3.5" height="14" rx="1" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  );
}

/**
 * Whether motion is reduced here: the person's system setting, or data-reduced-motion on an
 * ancestor ("always" reduces motion whatever the system says, "never" ignores the system setting,
 * and "always" wins). Follows changes to the system setting.
 */
function useReducedMotion(element: RefObject<HTMLElement | null>): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (node?.closest('[data-reduced-motion="always"]')) return setReduced(true);
    if (node?.closest('[data-reduced-motion="never"]')) return setReduced(false);
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [element]);
  return reduced;
}

/**
 * Slides that scroll sideways with arrows, dots and swipe. Left and Right (Up and Down when
 * vertical) move while focus is inside, and each move announces "Slide 2 of 4".
 */
export function Carousel({
  loop = false,
  autoplay = false,
  slidesPerView = 1,
  orientation = "horizontal",
  defaultIndex = 0,
  onIndexChange,
  className,
  style,
  children,
  onKeyDown,
  onFocus,
  onBlur,
  "aria-label": ariaLabel,
  ...props
}: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const perView = Math.max(1, Math.min(Math.floor(slidesPerView), count || 1));
  const last = Math.max(0, count - perView);
  const vertical = orientation === "vertical";
  const styles = carouselStyles({ orientation });

  const [index, setIndex] = useState(() => Math.min(Math.max(0, defaultIndex), last));
  const viewport = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reducedMotion = useReducedMotion(viewport);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const hasAutoplay = typeof autoplay === "number" && autoplay > 0 && count > perView;
  // Autoplay never starts with reduced motion; the person can still start it with the button.
  const [startedByPerson, setStartedByPerson] = useState(false);
  const wantsToPlay = hasAutoplay && playing && (!reducedMotion || startedByPerson);
  const running = wantsToPlay && !hovered && !focused;

  const slideElements = () =>
    Array.from(viewport.current?.children ?? []).filter(
      (element): element is HTMLElement => element instanceof HTMLElement,
    );

  const scrollToSlide = useCallback(
    (target: number, instant = false) => {
      const box = viewport.current;
      const slide = box?.children[target];
      if (!box || !(slide instanceof HTMLElement) || typeof box.scrollTo !== "function") return;
      const boxRect = box.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const rtl = getComputedStyle(box).direction === "rtl";
      const options: ScrollToOptions = vertical
        ? { top: box.scrollTop + slideRect.top - boxRect.top }
        : {
            left:
              box.scrollLeft +
              (rtl ? slideRect.right - boxRect.right : slideRect.left - boxRect.left),
          };
      // Without a behavior the box's own scroll-behavior applies: smooth, or instant with
      // reduced motion.
      box.scrollTo(instant ? { ...options, behavior: "instant" } : options);
    },
    [vertical],
  );

  // The slide a button, key or autoplay asked for, until the scroll comes to rest on it. A smooth
  // scroll that stalls or is cut short can snap back to where it started; the slide that was asked
  // for wins then, not the snap. A swipe, wheel or drag by the person clears it.
  const asked = useRef<number | null>(null);
  const moveTo = useCallback(
    (next: number) => {
      asked.current = next;
      scrollToSlide(next);
    },
    [scrollToSlide],
  );
  const personScrolls = () => {
    asked.current = null;
  };

  const goTo = (target: number) => {
    let next = target;
    if (next > last) next = loop ? 0 : last;
    if (next < 0) next = loop ? last : 0;
    if (next !== index) {
      setIndex(next);
      onIndexChange?.(next);
    }
    moveTo(next);
  };

  // The first slide in view at the start.
  useEffect(() => {
    if (index > 0) scrollToSlide(index, true);
    // Only once, on mount: later moves scroll from goTo.
  }, []);

  // A swipe or scroll that comes to rest sets the slide it landed on.
  const onScroll = () => {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const box = viewport.current;
      if (!box) return;
      const boxRect = box.getBoundingClientRect();
      const rtl = getComputedStyle(box).direction === "rtl";
      let nearest = 0;
      let distance = Number.POSITIVE_INFINITY;
      slideElements().forEach((slide, i) => {
        const rect = slide.getBoundingClientRect();
        const offset = vertical
          ? rect.top - boxRect.top
          : rtl
            ? rect.right - boxRect.right
            : rect.left - boxRect.left;
        if (Math.abs(offset) < distance) {
          distance = Math.abs(offset);
          nearest = i;
        }
      });
      const landed = Math.min(nearest, last);
      const wanted = asked.current;
      if (wanted !== null) {
        asked.current = null;
        // Cut short on the way: go on to the asked slide once more, and keep its index.
        if (landed !== wanted) {
          scrollToSlide(wanted);
          return;
        }
      }
      setIndex((current) => {
        if (current !== landed) onIndexChange?.(landed);
        return landed;
      });
    }, SETTLE_AFTER);
  };
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // Autoplay: moves on while running, and wraps from the last slide to the first.
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => {
    if (!running || typeof autoplay !== "number") return;
    const timer = setInterval(() => {
      const next = indexRef.current >= last ? 0 : indexRef.current + 1;
      indexRef.current = next;
      setIndex(next);
      onIndexChange?.(next);
      moveTo(next);
    }, autoplay);
    return () => clearInterval(timer);
  }, [running, autoplay, last, moveTo, onIndexChange]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true], [role=slider]")) return;
    const rtl = !vertical && getComputedStyle(event.currentTarget).direction === "rtl";
    const nextKey = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const previousKey = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === nextKey) goTo(index + 1);
    else if (event.key === previousKey) goTo(index - 1);
    else return;
    event.preventDefault();
  };

  // Focus inside stops autoplay, except on the pause button itself, which the person is using.
  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    setFocused(!(event.target as HTMLElement).closest("[data-slot=carousel-play]"));
  };
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event);
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  const atStart = !loop && index === 0;
  const atEnd = !loop && index >= last;
  const status = `Slide ${index + 1} of ${count}`;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel ?? (props["aria-labelledby"] ? undefined : "Slides")}
      data-slot="carousel"
      data-orientation={orientation}
      {...props}
      style={{ ...style, "--slides-per-view": perView } as CSSProperties}
      className={styles.root({ className })}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <div className={styles.frame()}>
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous slide"
          aria-disabled={atStart || undefined}
          data-slot="carousel-previous"
          className={styles.control()}
          onClick={() => {
            if (!atStart) goTo(index - 1);
          }}
        >
          <ChevronIcon
            direction="previous"
            className={styles.arrow({ className: "rtl:-scale-x-100" })}
          />
        </Button>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: hovering the slides pauses autoplay */}
        <div
          ref={viewport}
          data-slot="carousel-viewport"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the slides scroll, so their box takes focus for keyboard scrolling
          tabIndex={0}
          className={styles.viewport()}
          onScroll={onScroll}
          onPointerDown={personScrolls}
          onTouchStart={personScrolls}
          onWheel={personScrolls}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {slides.map((slide, i) => {
            const inView = i >= index && i < index + perView;
            return (
              // biome-ignore lint/a11y/useSemanticElements: the slide pattern is a group, not a form fieldset
              <div
                key={i}
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${i + 1} of ${count}`}
                data-slot="carousel-slide"
                data-active={inView || undefined}
                inert={!inView}
                className={styles.slide()}
              >
                {slide}
              </div>
            );
          })}
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next slide"
          aria-disabled={atEnd || undefined}
          data-slot="carousel-next"
          className={styles.control()}
          onClick={() => {
            if (!atEnd) goTo(index + 1);
          }}
        >
          <ChevronIcon
            direction="next"
            className={styles.arrow({ className: "rtl:-scale-x-100" })}
          />
        </Button>
      </div>
      <div className={styles.footer()}>
        {hasAutoplay ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={wantsToPlay ? "Pause slides" : "Play slides"}
            data-slot="carousel-play"
            className={styles.control()}
            onClick={() => {
              if (wantsToPlay) {
                setPlaying(false);
              } else {
                setPlaying(true);
                setStartedByPerson(true);
              }
            }}
          >
            {wantsToPlay ? <PauseIcon /> : <PlayIcon />}
          </Button>
        ) : null}
        {last > 0 ? (
          // biome-ignore lint/a11y/useSemanticElements: a set of buttons is a group, not a form fieldset
          <div role="group" aria-label="Choose a slide" className={styles.dots()}>
            {Array.from({ length: last + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                data-slot="carousel-dot"
                className={styles.dot()}
                onClick={() => goTo(i)}
              >
                <span className={styles.dotMark()} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {/* Read out after each move; quiet while autoplay runs so it doesn't talk over the page. */}
      <div aria-live={running ? "off" : "polite"} aria-atomic="true" className={styles.status()}>
        {status}
      </div>
    </section>
  );
}
