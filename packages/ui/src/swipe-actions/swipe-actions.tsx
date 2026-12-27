"use client";

import { Fragment, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken, springCurve } from "../../system/spring-curve";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../dropdown-menu";
import { Icon } from "../icon";
import { swipeActionsPresets } from "./presets";
import { type SwipeActionsProps, swipeActionsStyles } from "./styles";

/** How far a touch must move before it counts as a sideways swipe, in px. */
const slop = 8;

/**
 * A list row with actions behind it. On a touch screen, swipe the row toward the start edge past
 * `threshold` (80 px) and it stays open on its actions; a shorter swipe springs back. The same
 * actions are always in the row's "More actions" menu, for the keyboard, a mouse and screen
 * readers. In a right-to-left page the start edge is the right.
 */
export function SwipeActions(props: SwipeActionsProps) {
  const {
    actions,
    threshold: thresholdProp = 80,
    spring = "snappy",
    pointers = "touch",
    moreLabel = "More actions",
    className,
    children,
    ...rest
  } = withPreset(props, swipeActionsPresets);
  const threshold = Math.min(160, Math.max(40, thresholdProp));
  const own = useRef<HTMLDivElement | null>(null);
  const row = useRef<HTMLDivElement | null>(null);
  const tray = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const [open, setOpen] = useState(false);
  const offset = useRef(0);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    from: number;
    sideways?: boolean;
  } | null>(null);
  const ordered = [
    ...actions.filter((a) => !a.destructive),
    ...actions.filter((a) => a.destructive),
  ];

  /** -1 in a left-to-right page, where the start edge is the left; 1 in a right-to-left one. */
  const toward = () => (own.current && getComputedStyle(own.current).direction === "rtl" ? 1 : -1);

  const place = (x: number) => {
    offset.current = x;
    if (row.current) row.current.style.transform = `translateX(${x}px)`;
  };

  /** Settles the row open on its actions or closed, on the spring, from wherever it is now. */
  const settle = useCallback(
    (opening: boolean) => {
      const element = row.current;
      const width = tray.current?.offsetWidth ?? 0;
      const to = opening ? toward() * width : 0;
      const from = offset.current;
      setOpen(opening);
      if (!element) return;
      place(to);
      if (still || typeof element.animate !== "function" || from === to) return;
      const { easing, duration } = springCurve(
        readSpringToken(element, `--spring-${spring}`, [500, 32]),
      );
      element.animate(
        [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
        { duration, easing },
      );
    },
    [spring, still],
  );

  // A tap outside an open row closes it.
  useEffect(() => {
    if (!open) return;
    const close = (event: globalThis.PointerEvent) => {
      if (own.current && !own.current.contains(event.target as Node)) settle(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open, settle]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Only a touch swipes, unless `pointers` lets a mouse and pen too; the keyboard uses the menu.
    if (event.pointerType !== "touch" && (pointers !== "any" || event.button !== 0)) return;
    for (const animation of row.current?.getAnimations?.() ?? []) animation.cancel();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: offset.current,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (start.sideways === undefined) {
      if (Math.hypot(dx, dy) < slop) return;
      // A mostly upright move is a scroll of the list, and the row stays put.
      start.sideways = Math.abs(dx) > Math.abs(dy);
      if (start.sideways) event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    if (!start.sideways) return;
    const width = tray.current?.offsetWidth ?? 0;
    const sign = toward();
    let x = start.from + dx;
    // Past the tray, and back past its closed place, it gives way less and less.
    const reach = sign * x;
    if (reach > width) x = sign * (width + (reach - width) * 0.3);
    if (reach < 0) x = sign * (reach * 0.3);
    place(x);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    drag.current = null;
    if (!start || start.id !== event.pointerId || !start.sideways) return;
    const travelled = toward() * offset.current;
    settle(
      open ? travelled > (tray.current?.offsetWidth ?? 0) - threshold / 2 : travelled > threshold,
    );
  };

  const styles = swipeActionsStyles();
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape comes from the actions inside it.
    <div
      {...rest}
      ref={own}
      data-slot="swipe-actions"
      data-still={still ? "" : undefined}
      data-open={open ? "" : undefined}
      className={styles.root({ className })}
      onKeyDown={(event) => {
        rest.onKeyDown?.(event);
        if (event.key === "Escape" && open) settle(false);
      }}
    >
      <div
        ref={tray}
        className={styles.tray()}
        // Behind the row, out of the tab order and hidden from screen readers until a swipe shows
        // it; the menu holds the same actions for everyone else.
        aria-hidden={!open}
      >
        {ordered.map((action) => (
          <Button
            key={action.label}
            variant={action.destructive ? "destructive" : "secondary"}
            className={styles.action()}
            tabIndex={open ? 0 : -1}
            startIcon={action.icon}
            onClick={() => {
              action.onSelect();
              settle(false);
            }}
          >
            {action.label}
          </Button>
        ))}
      </div>
      <div
        ref={row}
        data-slot="swipe-actions-row"
        className={styles.row()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className={styles.content()}>{children}</div>
        <DropdownMenu
          align="end"
          trigger={
            <Button variant="ghost" size="icon" aria-label={moreLabel} className={styles.more()}>
              <Icon name="more-horizontal" />
            </Button>
          }
        >
          {ordered.map((action, index) => (
            <Fragment key={action.label}>
              {action.destructive && index > 0 && !ordered[index - 1]?.destructive ? (
                <DropdownMenuSeparator />
              ) : null}
              <DropdownMenuItem
                variant={action.destructive ? "destructive" : "default"}
                // Base UI calls onClick and Radix onSelect, by pointer or keyboard alike. Spread,
                // so the installed item, which knows only its own primitive's prop, still accepts it.
                {...{ onClick: action.onSelect, onSelect: action.onSelect }}
              >
                {action.label}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenu>
      </div>
    </div>
  );
}
