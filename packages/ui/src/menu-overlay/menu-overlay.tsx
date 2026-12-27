"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { useInks } from "../../system/ink";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve } from "../../system/spring-curve";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "../dialog";
import { Icon } from "../icon";
import { menuOverlayPresets } from "./presets";
import { type MenuOverlayProps, menuOverlayCss, menuOverlayStyles, waits } from "./styles";

/** How far a tile leans, by its place: never the same way as the one beside it. */
const leans = [-5, 4, -3, 6, -6, 3];

/** The two strokes of a menu, which turn into a cross in the open one. */
function Mark({ className, turn }: { className: string; turn?: string }) {
  return (
    <span aria-hidden="true" className={className}>
      {[-1, 1].map((way) => (
        <span
          key={way}
          className={turn}
          style={
            {
              "--menu-was": `translateY(${way * 3}px)`,
              "--menu-is": `rotate(${way * -45}deg)`,
              ...(turn ? undefined : { transform: "var(--menu-was)" }),
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

type ScreenProps = Pick<MenuOverlayProps, "links" | "current" | "onPick" | "logo" | "footer"> &
  Required<
    Pick<
      MenuOverlayProps,
      | "style"
      | "color"
      | "color2"
      | "numbers"
      | "side"
      | "panels"
      | "bounce"
      | "label"
      | "menuLabel"
      | "closeLabel"
    >
  > & {
    still: boolean;
    closing: boolean;
    /** The page's bar, whose place this one takes. */
    bar: () => HTMLElement | null;
    /** Its Close button, given the words and the mark. */
    close: (className: string, contents: ReactNode) => ReactNode;
    onClosed: () => void;
    onLeave: () => void;
    /** The pointer came onto the menu, or went off it. */
    onOver: (over: boolean) => void;
  };

/** What the open menu shows, over the page's own bar. */
export function MenuScreen({
  links,
  current,
  onPick,
  logo,
  footer,
  style: look,
  color,
  color2,
  numbers,
  side,
  panels,
  bounce,
  label,
  menuLabel,
  closeLabel,
  still,
  closing,
  bar,
  close,
  onClosed,
  onLeave,
  onOver,
}: ScreenProps) {
  const screen = useRef<HTMLDivElement | null>(null);
  const inks = useInks(screen, [tokenColor(color), tokenColor(color2)]);
  const place = useRef<HTMLDivElement | null>(null);
  const styles = menuOverlayStyles({ style: look, open: true });
  const cards = look === "cards";
  const shown = cards ? links.slice(0, 3) : links;
  const count = Math.round(Math.min(2, Math.max(0, panels)));
  const latest = useRef({ bar, onClosed });
  latest.current = { bar, onClosed };

  // Lies on the page's bar, and stays on it when the window changes size.
  useLayoutEffect(() => {
    const [root, box] = [screen.current, place.current];
    if (!root || !box) return;
    const settle = () => {
      const [from, frame] = [
        latest.current.bar()?.getBoundingClientRect(),
        root.getBoundingClientRect(),
      ];
      if (!from) return;
      Object.assign(box.style, {
        left: `${from.left - frame.left}px`,
        top: `${from.top - frame.top}px`,
        width: `${from.width}px`,
      });
      const most = frame.bottom - from.top - 8;
      box.style.setProperty("--menu-high", `${Math.max(160, most)}px`);
      const tall = box.offsetHeight;
      const corner = from.height / 2;
      root.style.setProperty(
        "--menu-shut",
        `inset(0 0 ${Math.max(0, tall - from.height)}px 0 round ${corner}px)`,
      );
    };
    const { easing, duration } = springCurve(
      readSpringToken(root, "--spring-gentle", [260, 30]),
      0,
      Math.min(1, Math.max(0, bounce)),
    );
    root.style.setProperty("--menu-spring", easing);
    root.style.setProperty("--menu-spring-time", `${duration}ms`);
    settle();
    window.addEventListener("resize", settle);
    return () => window.removeEventListener("resize", settle);
  }, [bounce]);

  // Gone once everything that leaves has left.
  useEffect(() => {
    if (!closing) return;
    let gone = false;
    const leaving = screen.current?.getAnimations?.({ subtree: true }) ?? [];
    Promise.allSettled(leaving.map((animation) => animation.finished)).then(() => {
      if (!gone) latest.current.onClosed();
    });
    return () => {
      gone = true;
    };
  }, [closing]);

  /** Tab goes round inside the menu, also where it is only a part of the page. */
  const keepIn = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const stops = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)"),
    ];
    const [first, last] = [stops[0], stops[stops.length - 1]];
    const from = event.shiftKey ? first : last;
    if (document.activeElement !== from) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };
  const go = (link: { label: string; href: string }) => (event: MouseEvent<HTMLAnchorElement>) => {
    onPick?.(link, event);
    onLeave();
  };
  const own = (index: number) =>
    ({
      "--menu-nth": index,
      "--menu-back": shown.length - 1 - index,
      "--menu-lean": `${leans[index % leans.length]}deg`,
      "--menu-tile": index % 2 ? "var(--menu-color2)" : "var(--menu-color)",
      "--menu-tile-ink": inks[index % 2],
    }) as CSSProperties;

  const roll = (from: string, to: string) =>
    ({ "--menu-was": `translateY(${from})`, "--menu-is": `translateY(${to})` }) as CSSProperties;
  const top = (
    <div className={styles.bar()}>
      {logo ? <div className={styles.logo()}>{logo}</div> : null}
      <div className={styles.space()} />
      {close(
        styles.toggle(),
        <>
          <span className={styles.words()}>
            <span aria-hidden="true" className={styles.turn()} style={roll("0", "-110%")}>
              {menuLabel}
            </span>
            <span className={styles.turn()} style={roll("110%", "0")}>
              {closeLabel}
            </span>
          </span>
          <Mark className={styles.mark()} turn={styles.turn()} />
        </>,
      )}
    </div>
  );
  const list = (
    <nav aria-label={label} className={cards ? undefined : "contents"}>
      {/* biome-ignore lint/a11y/noRedundantRoles: a list without markers loses its role in Safari */}
      <ul role="list" className={styles.list()}>
        {shown.map((link, index) => {
          const contents = (
            <>
              {look === "list" && numbers ? (
                <span aria-hidden="true" className={styles.number()} style={waits}>
                  {String(index + 1).padStart(2, "0")}
                </span>
              ) : null}
              <span className={styles.words2()}>
                <span style={look === "list" ? waits : undefined}>{link.label}</span>
              </span>
              {cards ? <Icon name="arrow-right" size="sm" className="rtl:-scale-x-100" /> : null}
            </>
          );
          return (
            <li
              key={link.href}
              className={styles.row()}
              style={{ ...own(index), ...(look === "list" ? undefined : waits) }}
            >
              <a
                href={link.href}
                aria-current={link.href === current ? "page" : undefined}
                className={styles.link()}
                onClick={go(link)}
              >
                {contents}
              </a>
              {cards && link.links?.length ? (
                // biome-ignore lint/a11y/noRedundantRoles: a list without markers loses its role in Safari
                <ul role="list" className={styles.inner()}>
                  {link.links.map((inner) => (
                    <li key={inner.href}>
                      <a
                        href={inner.href}
                        aria-current={inner.href === current ? "page" : undefined}
                        className={styles.innerLink()}
                        onClick={go(inner)}
                      >
                        {inner.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only keeps Tab and a press beside the menu
    <div
      ref={screen}
      data-menu-screen={look}
      data-still={still ? "" : undefined}
      data-closing={closing ? "" : undefined}
      className={styles.screen()}
      style={
        {
          "--menu-color": tokenColor(color),
          "--menu-color2": tokenColor(color2),
          "--menu-ink":
            tokenColor(color) === "var(--accent)" ? "var(--accent-text)" : tokenColor(color),
          "--menu-panels": count,
          "--menu-cards": shown.length,
          "--menu-wait": still
            ? "0s"
            : `calc(var(--stagger) * ${look === "list" ? 7 + count * 1.75 : 1.5})`,
        } as CSSProperties
      }
      data-side={side}
      onKeyDown={keepIn}
      onClick={(event) => {
        const target = event.target as Element;
        if (look !== "list" && !target.closest("a,button,[data-menu-place],li")) onLeave();
      }}
    >
      {look === "list"
        ? Array.from({ length: count }, (_, i) => (
            <div
              key={i === 0 ? "first" : "second"}
              aria-hidden="true"
              data-menu-panel=""
              className={styles.panel()}
              style={
                {
                  "--menu-nth": i,
                  background: `var(--menu-color${i ? "2" : ""})`,
                } as CSSProperties
              }
            />
          ))
        : null}
      <div
        ref={place}
        data-menu-place=""
        className={styles.place()}
        onPointerEnter={() => onOver(true)}
        onPointerLeave={() => onOver(false)}
      >
        {cards ? (
          <div className={styles.body()}>
            {top}
            {list}
            {footer ? <div className={styles.footer()}>{footer}</div> : null}
          </div>
        ) : (
          top
        )}
      </div>
      <div className={styles.ground()}>
        {cards ? null : (
          <div className={styles.body()}>
            {list}
            {footer ? <div className={styles.footer()}>{footer}</div> : null}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * A site header whose Menu button opens a full-screen menu. The open menu lies exactly over the
 * header, so the button seems to turn into Close menu where it is.
 */
export function MenuOverlay(props: MenuOverlayProps) {
  const {
    links,
    current,
    onPick,
    onOpenChange,
    label = "Main",
    style: look = "list",
    color = "accent",
    color2 = "chart-2",
    numbers = true,
    side = "end",
    panels = 2,
    bounce = 0.3,
    openOn = "click",
    menuLabel = "Menu",
    closeLabel = "Close menu",
    logo,
    footer,
    container,
    className,
    ref,
    ...rest
  } = withPreset<MenuOverlayProps>(props, menuOverlayPresets);
  const own = useRef<HTMLElement | null>(null);
  const bar = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const [phase, setPhase] = useState<"shut" | "open" | "closing">("shut");
  const styles = menuOverlayStyles({ style: look, open: false });
  const away = phase === "shut" ? undefined : "opacity-0";
  const hovers = look === "cards" && openOn === "hover";
  /** Closed under the pointer, it waits for the pointer to leave before it opens to it again. */
  const wary = useRef(false);
  const openedAt = useRef(0);
  const leaves = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(leaves.current), []);

  const open = () => {
    openedAt.current = performance.now();
    setPhase("open");
    if (phase === "shut") onOpenChange?.(true);
  };
  const leave = () => {
    clearTimeout(leaves.current);
    wary.current = true;
    setPhase((now) => (now === "open" ? "closing" : now));
  };

  return (
    <nav
      aria-label={label}
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="menu-overlay"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <style href="kolam-menu-overlay" precedence="kolam">
        {menuOverlayCss}
      </style>
      <Dialog
        open={phase !== "shut"}
        onOpenChange={(next) => {
          if (next) open();
          // A click meant for the button that hovering has just turned into Close.
          else if (!hovers || performance.now() - openedAt.current > 400) leave();
        }}
        size="full"
        adaptive="dialog"
        container={container}
      >
        <div
          ref={bar}
          className={styles.bar()}
          onPointerEnter={(event) => {
            if (hovers && event.pointerType === "mouse" && !wary.current) open();
          }}
          onPointerLeave={() => {
            wary.current = false;
          }}
        >
          {/* The open menu's own bar shows these in the same place. */}
          {logo ? <div className={styles.logo({ className: away })}>{logo}</div> : null}
          <div className={styles.space()} />
          <DialogTrigger variant="ghost" className={styles.toggle({ className: away })}>
            <span className={styles.words()}>{menuLabel}</span>
            <Mark className={styles.mark()} />
          </DialogTrigger>
        </div>
        <DialogContent aria-label={label} closeButton={false} className={styles.dialog()}>
          <MenuScreen
            {...{ links, current, onPick, logo, footer, color, color2, numbers, side, panels }}
            {...{ bounce, label, menuLabel, closeLabel, still }}
            style={look}
            closing={phase !== "open"}
            bar={() => bar.current}
            close={(classes, contents) => (
              <DialogClose variant="ghost" className={classes}>
                {contents}
              </DialogClose>
            )}
            onClosed={() => {
              setPhase("shut");
              onOpenChange?.(false);
            }}
            onLeave={leave}
            onOver={(over) => {
              clearTimeout(leaves.current);
              // A moment's grace, for a pointer that cuts a corner.
              if (hovers && !over) leaves.current = setTimeout(leave, 200);
            }}
          />
        </DialogContent>
      </Dialog>
    </nav>
  );
}
