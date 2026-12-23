"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { addIndicatorCss, edgesWithin, placeIndicator } from "../../system/indicator";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve } from "../../system/spring-curve";
import { Icon } from "../icon";
import type { Gooey } from "./nav-pill.engine";
import { navPillPresets } from "./presets";
import {
  type NavPillLink,
  type NavPillProps,
  navPillCss,
  navPillStyles,
  pillEdges,
} from "./styles";

const keep = (value: number, most: number) =>
  Math.min(most, Math.max(0, Number.isFinite(value) ? value : 0));

/**
 * Links for a site header with a pill that slides to the link under the pointer or the focus, and
 * back to the page the visitor is on. The pill reads the same indicator tokens as Tabs, so it
 * stretches as they do. `fill` fills each link from below, and `gooey` flows between them.
 */
export function NavPill(props: NavPillProps) {
  const {
    links,
    current,
    onPick,
    label = "Main",
    style: look = "pill",
    surface = "glass",
    size = "md",
    bounce = 0.3,
    drops = 8,
    collapse = "auto",
    menuLabel = "Menu",
    logo,
    action,
    className,
    ref,
    onKeyDown,
    onBlur,
    ...rest
  } = withPreset<NavPillProps>(props, navPillPresets);
  const own = useRef<HTMLElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLUListElement | null>(null);
  const pill = useRef<HTMLDivElement | null>(null);
  const menu = useRef<HTMLButtonElement | null>(null);
  const gooey = useRef<Gooey | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const panelId = useId();
  const [picked, setPicked] = useState(links[0]?.href);
  const [aimed, setAimed] = useState<string>();
  const [folded, setFolded] = useState(false);
  const [open, setOpen] = useState(false);
  const home = links.findIndex(({ href }) => href === (current ?? picked));
  const aim = links.findIndex(({ href }) => href === aimed);
  const at = aim < 0 ? home : aim;
  const swing = keep(bounce, 1);
  const flow = useRef({ drops: 0, bounce: 0 });
  flow.current = { drops: Math.round(keep(drops, 16)), bounce: swing };
  const moving = !still && onScreen;
  const styles = navPillStyles({ style: look, surface, size });

  /** A link's box on the row. */
  const boxOf = (index: number) =>
    list.current?.children[index]?.firstElementChild?.getBoundingClientRect();
  /** The same as the liquid pill takes it, in px from the row's left side. */
  const placeOf = (index: number) => {
    const [box, frame] = [boxOf(index), list.current?.getBoundingClientRect()];
    return box && frame && box.width
      ? { left: box.left - frame.left, right: box.right - frame.left }
      : undefined;
  };

  const last = useRef(-1);
  const place = (moves: boolean) => {
    const [cover, row, root] = [pill.current, list.current, own.current];
    const box = boxOf(at);
    if (!cover || !row || !root || look === "fill") return;
    const was = last.current;
    last.current = at;
    cover.toggleAttribute("data-shown", Boolean(box?.width));
    if (!box?.width) return;
    if (look === "gooey") {
      const spot = placeOf(at);
      if (spot) gooey.current?.aim(spot, !moves || was < 0);
      return;
    }
    const rtl = getComputedStyle(row).direction === "rtl";
    // Nothing to slide from: it shows where it is.
    if (was < 0) cover.removeAttribute("data-ready");
    const way = moves && was >= 0 && was !== at ? (at > was ? "forward" : "backward") : null;
    if (way) cover.style.setProperty("--nav-pill-way", way === "forward" ? "1" : "-1");
    placeIndicator(cover, root, edgesWithin(row.getBoundingClientRect(), box, rtl), way);
  };
  const latest = useRef(place);
  latest.current = place;

  useLayoutEffect(() => latest.current(moving), [at, folded]);
  useLayoutEffect(() => {
    if (pill.current && look === "pill") {
      addIndicatorCss();
      pill.current.style.removeProperty("clip-path");
    }
    last.current = -1;
    latest.current(false);
  }, [look, size, still, links]);

  useEffect(() => {
    const cover = pill.current;
    if (look !== "gooey" || !cover) return;
    let gone = false;
    import("./nav-pill.engine").then(({ createGooey }) => {
      if (gone || typeof createGooey !== "function") return;
      gooey.current = createGooey(cover, () => flow.current);
      latest.current(false);
    });
    return () => {
      gone = true;
      gooey.current?.stop();
      gooey.current = null;
    };
  }, [look]);

  // The label's roll is a spring, worked out once from the scheme's own.
  useEffect(() => {
    const root = own.current;
    if (!root || look !== "fill") return;
    const { easing, duration } = springCurve(
      readSpringToken(root, "--spring-gentle", [260, 30]),
      0,
      swing,
    );
    root.style.setProperty("--nav-roll", easing);
    root.style.setProperty("--nav-roll-time", `${duration}ms`);
  }, [look, swing]);

  // Folds into the button when the row is wider than its room, and measures again when either
  // changes size, such as when the page's font arrives.
  useEffect(() => {
    const [root, row] = [own.current, list.current];
    const room = root?.parentElement;
    if (!root || !row || !room || typeof ResizeObserver !== "function") return;
    const measure = () => {
      const inside = getComputedStyle(room);
      const wide =
        room.clientWidth -
        (Number.parseFloat(inside.paddingLeft) || 0) -
        (Number.parseFloat(inside.paddingRight) || 0);
      const others = [...root.children].filter(
        (child) => child !== track.current && !child.hasAttribute("data-fold"),
      );
      const taken = others.reduce(
        (sum, child) => sum + (child as HTMLElement).offsetWidth + 8,
        root.offsetWidth - root.clientWidth + 16,
      );
      setFolded(collapse === "auto" && row.offsetWidth + taken > wide + 1);
      latest.current(false);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(room);
    observer.observe(row);
    return () => observer.disconnect();
  }, [collapse]);

  // The list opens under the middle of the bar, moved in when that would leave the bar's room.
  const panel = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const [box, root, room] = [panel.current, own.current, own.current?.parentElement];
    if (!open || !box || !root || !room) return;
    const [bar, space] = [root.getBoundingClientRect(), room.getBoundingClientRect()];
    const middle = (bar.width - box.offsetWidth) / 2;
    const most = space.right - bar.left - box.offsetWidth;
    box.style.left = `${Math.max(space.left - bar.left, Math.min(most, middle)) - root.clientLeft}px`;
  }, [open]);

  useEffect(() => {
    if (!folded) setOpen(false);
  }, [folded]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!own.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const pick = (link: NavPillLink, index: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    onPick?.(link, event);
    setOpen(false);
    if (index === home) return;
    const from = placeOf(home);
    setPicked(link.href);
    setAimed(link.href);
    if (look !== "gooey" || !moving || !from) return;
    const to = placeOf(index);
    if (!to) return;
    // By touch the pill is still at the old link, and breaks there.
    gooey.current?.pour(from, to);
    last.current = index;
  };
  const hover = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType === "touch") return;
    const link = (event.target as Element).closest("a")?.getAttribute("href");
    if (link) setAimed(link);
  };
  const back = () => {
    const focused = list.current?.querySelector("a:focus-visible")?.getAttribute("href");
    setAimed(focused ?? undefined);
  };

  const contents = (link: NavPillLink) => (
    <>
      {link.icon}
      {link.label}
    </>
  );
  const row = (copy: boolean) => {
    const parts = navPillStyles({ style: look, surface, size, copy });
    const Tag = copy ? "span" : "a";
    return links.map((link, index) => (
      <li key={link.href} className="flex">
        <Tag
          {...(copy
            ? {}
            : {
                href: link.href,
                "aria-current": index === home ? ("page" as const) : undefined,
                "data-lit": look === "fill" && index === aim ? "" : undefined,
                onClick: pick(link, index),
              })}
          className={parts.link()}
        >
          {look === "fill" ? (
            <>
              <span aria-hidden="true" className={parts.fill()} />
              <span className={parts.roll()}>
                <span className={parts.label()}>{contents(link)}</span>
                <span aria-hidden="true" className={parts.second()}>
                  {contents(link)}
                </span>
              </span>
            </>
          ) : (
            contents(link)
          )}
          {!copy && index === home && (look === "fill" || (aim >= 0 && aim !== home)) ? (
            <span aria-hidden="true" data-here="" className={parts.dot()} />
          ) : null}
        </Tag>
      </li>
    ));
  };

  return (
    <nav
      aria-label={label}
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="nav-pill"
      data-nav-style={look}
      data-folded={folded ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        menu.current?.focus();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false);
      }}
    >
      <style href="kolam-nav-pill" precedence="kolam">
        {navPillCss}
      </style>
      {logo ? <div className={styles.logo()}>{logo}</div> : null}
      <div ref={track} className={folded ? styles.folded() : styles.track()}>
        <ul
          ref={list}
          className={styles.list()}
          onPointerOver={hover}
          onPointerLeave={back}
          onFocus={(event: FocusEvent<HTMLUListElement>) => {
            if (event.target.matches(":focus-visible"))
              setAimed(event.target.getAttribute("href") ?? undefined);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setAimed(undefined);
          }}
        >
          {row(false)}
        </ul>
        {look === "fill" ? null : (
          <div
            ref={pill}
            aria-hidden="true"
            data-pill=""
            className={styles.pill()}
            style={
              {
                ...pillEdges,
                "--nav-pill-far": `calc(var(--nav-pill-way, 1) * ${(swing * 14).toFixed(1)}px)`,
              } as CSSProperties
            }
          >
            <ul className={styles.list()}>{row(true)}</ul>
          </div>
        )}
      </div>
      {folded ? (
        <button
          ref={menu}
          type="button"
          data-fold=""
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          className={styles.menu()}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "x" : "menu"} />
          {menuLabel}
        </button>
      ) : null}
      {action}
      {folded && open ? (
        <div ref={panel} id={panelId} data-fold="" className={styles.panel()}>
          <ul className={styles.panelList()}>
            {links.map((link, index) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={index === home ? "page" : undefined}
                  className={styles.panelLink()}
                  onClick={pick(link, index)}
                >
                  {contents(link)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
