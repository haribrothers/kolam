"use client";

import {
  Children,
  type CSSProperties,
  cloneElement,
  isValidElement,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { isSpace, wordsOf } from "../../system/text";
import { scrollTextRevealPresets } from "./presets";
import { type ScrollTextRevealProps, scrollTextRevealCss, scrollTextRevealStyles } from "./styles";

/** The words in some content, however its markup nests. */
const plainText = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child)
        ? plainText(child.props.children)
        : String(child),
    )
    .join("");

/** The nearest box that scrolls the element, and whether it is what the browser's timeline follows. */
function scrollerOf(element: HTMLElement): { box: HTMLElement; followed: boolean } {
  const page = (document.scrollingElement ?? document.documentElement) as HTMLElement;
  let followed = true;
  for (let box = element.parentElement; box && box !== page; box = box.parentElement) {
    const { overflowY } = getComputedStyle(box);
    if (box === document.body || overflowY === "visible" || overflowY === "clip") continue;
    if (box.scrollHeight > box.clientHeight + 1 && overflowY !== "hidden") return { box, followed };
    // A box that only hides its overflow never scrolls, but a scroll timeline would follow it.
    followed = false;
  }
  return { box: page, followed };
}

/**
 * Finds where the reading starts and ends, in px of the paragraph's way through its scroller, and
 * keeps it right as either changes size. Returns the function that stops it.
 */
function follow(root: HTMLElement): () => void {
  const { box, followed } = scrollerOf(root);
  const isPage = box === document.scrollingElement || box === document.documentElement;
  const native =
    followed && typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()");
  root.toggleAttribute("data-script", !native);
  root.toggleAttribute("data-live", true);
  const target: HTMLElement | Window = isPage ? window : box;
  let from = 0;
  let to = 1;
  let frame = 0;

  /** How far the paragraph has come: 0 as its top reaches the bottom edge of the scroller. */
  const come = () => {
    const top = isPage ? 0 : box.getBoundingClientRect().top + box.clientTop;
    const { top: own } = root.getBoundingClientRect();
    return box.clientHeight - (own - top);
  };
  const read = () => {
    frame = 0;
    root.style.setProperty("--k-read", String((come() - from) / (to - from)));
  };
  const measure = () => {
    const height = box.clientHeight;
    // The first word brightens a little above the bottom edge, the last one by the middle.
    // Near the end of the page the last word is due where the scrolling ends.
    const most = come() + box.scrollHeight - height - box.scrollTop;
    to = Math.max(1, Math.min(most, root.offsetHeight + height * 0.5));
    from = Math.min(to - 1, height * 0.15);
    root.style.setProperty("--k-from", `${from}px`);
    root.style.setProperty("--k-to", `${to}px`);
    if (!native) read();
  };
  const scrolled = () => {
    if (!frame) frame = requestAnimationFrame(read);
  };
  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(root);
  sizes.observe(box);
  // Without scroll timelines it listens to the scroll, and only while the paragraph is on screen.
  const seen = native
    ? undefined
    : new IntersectionObserver(([entry]) => {
        target.removeEventListener("scroll", scrolled);
        if (entry?.isIntersecting) target.addEventListener("scroll", scrolled, { passive: true });
        read();
      });
  seen?.observe(root);
  return () => {
    sizes.disconnect();
    seen?.disconnect();
    target.removeEventListener("scroll", scrolled);
    cancelAnimationFrame(frame);
    root.removeAttribute("data-live");
  };
}

/**
 * A paragraph whose words brighten in reading order as it is scrolled through the page, and dim
 * again on the way back. Its content can hold plain markup such as `<strong>`. Screen readers get
 * the whole text at once; with reduced motion every word is already bright.
 */
export function ScrollTextReveal(props: ScrollTextRevealProps) {
  const {
    children,
    as = "p",
    effect = "brighten",
    blur: asked = 0,
    spread = 4,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, scrollTextRevealPresets);
  // Every choice of element takes the same props; "p" stands for them all.
  const Element = as as "p";
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const blur = Math.min(8, Math.max(0, asked));
  const styles = scrollTextRevealStyles();
  const text = plainText(children);
  const count = wordsOf(text).filter((word) => !isSpace(word)).length;
  const share = Math.min(1, Math.max(1, spread) / Math.max(1, count));

  useLayoutEffect(() => {
    if (still || !own.current || typeof IntersectionObserver !== "function") return;
    return follow(own.current);
  }, [still]);

  let at = 0;
  /** The same content with every word in a span of its own, numbered in reading order. */
  const split = (node: ReactNode): ReactNode =>
    Children.map(node, (child) => {
      if (isValidElement<{ children?: ReactNode }>(child))
        return cloneElement(child, undefined, split(child.props.children));
      if (typeof child !== "string" && typeof child !== "number") return child;
      return wordsOf(String(child)).map((word) => {
        if (isSpace(word)) return word;
        const start = count > 1 ? (at / (count - 1)) * (1 - share) : 0;
        at += 1;
        return (
          <span
            key={at}
            data-read-word=""
            className={styles.word()}
            style={
              { "--k-a": start.toFixed(4), "--k-b": (start + share).toFixed(4) } as CSSProperties
            }
          >
            {word}
          </span>
        );
      });
    });

  return (
    <>
      <style href="kolam-scroll-text-reveal" precedence="kolam">
        {scrollTextRevealCss}
      </style>
      <Element
        {...rest}
        ref={shareRef(own, ref as Ref<HTMLElement>)}
        data-slot="scroll-text-reveal"
        data-still={still ? "" : undefined}
        className={styles.root({ className })}
        style={
          {
            "--k-name": blur > 0 ? "kolam-read-blur" : "kolam-read",
            "--k-lift": effect === "rise" ? "6px" : "0px",
            "--k-blur": `${blur}px`,
            ...style,
          } as CSSProperties
        }
      >
        <span className={styles.full()}>{text}</span>
        <span dir="auto" aria-hidden="true">
          {split(children)}
        </span>
      </Element>
    </>
  );
}
