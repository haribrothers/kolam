"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";
import { useRef } from "react";
import { highlightGlide } from "../../system/glide";
import { dropdownMenuStyles, MenuContainerContext, MenuKindContext } from "../dropdown-menu";
import { type MenubarProps, menubarStyles } from "./styles";

const menu = dropdownMenuStyles();
const styles = menubarStyles();

/**
 * A row of menus like a desktop app: File, Edit, View. Down opens a menu, Left and Right move
 * between menus and keep them open, Esc closes. For editors and tools; websites use the
 * navigation menu instead.
 */
export function Menubar({
  menus,
  defaultValue,
  "aria-label": ariaLabel,
  container,
  className,
}: MenubarProps) {
  // Popups render at the end of the page, so they take the reading direction along.
  const direction = useDirection();
  return (
    <BaseMenubar aria-label={ariaLabel} data-slot="menubar" className={styles.root({ className })}>
      {menus.map((item) => (
        <Menu.Root key={item.label} defaultOpen={defaultValue === item.label}>
          <Menu.Trigger data-slot="menubar-trigger" className={styles.trigger()}>
            {item.label}
          </Menu.Trigger>
          <Menu.Portal container={container ?? undefined}>
            <Menu.Positioner
              side="bottom"
              align="start"
              sideOffset={4}
              collisionPadding={8}
              className={menu.positioner()}
            >
              <MenubarPopup
                dir={direction}
                data-slot="menubar-popup"
                className={menu.popup({ class: "max-h-(--available-height)" })}
              >
                <MenuKindContext value="menubar">
                  <MenuContainerContext value={container}>{item.items}</MenuContainerContext>
                </MenuKindContext>
              </MenubarPopup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ))}
    </BaseMenubar>
  );
}

/**
 * A menu's popup. It hands focus back to its trigger when it closes, unless focus already left it
 * for another menu: after Left or Right, the menu that closes can finish its exit after Esc has
 * closed its neighbour, and must not pull focus off the neighbour's trigger.
 */
function MenubarPopup({ onFocus, onBlur, ...props }: React.ComponentProps<typeof Menu.Popup>) {
  const left = useRef(false);
  return (
    <Menu.Popup
      ref={highlightGlide}
      {...props}
      onFocus={(event) => {
        left.current = false;
        onFocus?.(event);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) left.current = true;
        onBlur?.(event);
      }}
      finalFocus={() => !left.current}
    />
  );
}
