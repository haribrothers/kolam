"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";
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
              <Menu.Popup
                dir={direction}
                data-slot="menubar-popup"
                className={menu.popup({ class: "max-h-(--available-height)" })}
              >
                <MenuKindContext value="menubar">
                  <MenuContainerContext value={container}>{item.items}</MenuContainerContext>
                </MenuKindContext>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ))}
    </BaseMenubar>
  );
}
