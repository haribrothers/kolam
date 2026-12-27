"use client";

import { ContextMenu as RadixContextMenu, Direction as RadixDirection } from "radix-ui";
import { useEffect, useRef } from "react";
import { highlightGlide } from "../../system/glide";
import { dropdownMenuStyles, MenuContainerContext, MenuKindContext } from "../dropdown-menu";
import {
  type ContextMenuProps,
  contextMenuStyles,
  longPressDelay,
  openFromKeyboard,
} from "./styles";

const menu = dropdownMenuStyles();
const styles = contextMenuStyles();

/** A touch that stays within this many pixels of where it started still counts as a press. */
const moveThreshold = 10;

/**
 * The same menu as a dropdown, opened at the pointer by a right-click or a long-press, or at the
 * focused element by Shift + F10 or the Menu key. Every action in it must also be reachable
 * another way.
 */
export function ContextMenu({
  items,
  onOpenChange,
  container,
  className,
  children,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: ContextMenuProps) {
  // Radix waits longer before a long-press opens the menu; this opens it after the shared delay
  // by firing the contextmenu event Radix already listens for.
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const direction = RadixDirection.useDirection();
  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(
    () => () => {
      if (press.current) window.clearTimeout(press.current.timer);
    },
    [],
  );

  return (
    <RadixContextMenu.Root onOpenChange={onOpenChange}>
      <RadixContextMenu.Trigger asChild>
        {/* The area takes its role from the props; its handlers only open the menu, which is
            never the only way to reach an action. */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: see above */}
        <div
          data-slot="context-menu-area"
          className={styles.area({ className })}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            openFromKeyboard(event);
          }}
          onPointerDown={(event) => {
            onPointerDown?.(event);
            if (event.pointerType === "mouse") return;
            cancelPress();
            const target = event.currentTarget;
            const { clientX: x, clientY: y } = event;
            press.current = {
              x,
              y,
              timer: window.setTimeout(() => {
                press.current = null;
                target.dispatchEvent(
                  new MouseEvent("contextmenu", {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                  }),
                );
              }, longPressDelay),
            };
          }}
          onPointerMove={(event) => {
            onPointerMove?.(event);
            const start = press.current;
            if (
              start &&
              (Math.abs(event.clientX - start.x) > moveThreshold ||
                Math.abs(event.clientY - start.y) > moveThreshold)
            ) {
              cancelPress();
            }
          }}
          onPointerUp={(event) => {
            onPointerUp?.(event);
            cancelPress();
          }}
          onPointerCancel={(event) => {
            onPointerCancel?.(event);
            cancelPress();
          }}
          {...props}
        >
          {children}
        </div>
      </RadixContextMenu.Trigger>
      <RadixContextMenu.Portal container={container ?? undefined}>
        <RadixContextMenu.Content
          data-slot="context-menu-popup"
          ref={highlightGlide}
          // Below the pointer and just past it in the reading direction (right, or left in right
          // to left), with the first item under it, as on Base UI.
          side={direction === "rtl" ? "left" : "right"}
          alignOffset={-5}
          collisionPadding={8}
          className={menu.popup({
            class: "max-h-(--radix-context-menu-content-available-height)",
          })}
        >
          <MenuKindContext value="context">
            <MenuContainerContext value={container}>{items}</MenuContainerContext>
          </MenuKindContext>
        </RadixContextMenu.Content>
      </RadixContextMenu.Portal>
    </RadixContextMenu.Root>
  );
}
