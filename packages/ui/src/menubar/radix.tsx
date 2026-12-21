"use client";

import { Menubar as RadixMenubar } from "radix-ui";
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
  return (
    <RadixMenubar.Root
      defaultValue={defaultValue}
      aria-label={ariaLabel}
      data-slot="menubar"
      className={styles.root({ className })}
    >
      {menus.map((item) => (
        <RadixMenubar.Menu key={item.label} value={item.label}>
          <RadixMenubar.Trigger data-slot="menubar-trigger" className={styles.trigger()}>
            {item.label}
          </RadixMenubar.Trigger>
          <RadixMenubar.Portal container={container ?? undefined}>
            <RadixMenubar.Content
              data-slot="menubar-popup"
              ref={highlightGlide}
              align="start"
              sideOffset={4}
              collisionPadding={8}
              className={menu.popup({
                class: "max-h-(--radix-menubar-content-available-height)",
              })}
            >
              <MenuKindContext value="menubar">
                <MenuContainerContext value={container}>{item.items}</MenuContainerContext>
              </MenuKindContext>
            </RadixMenubar.Content>
          </RadixMenubar.Portal>
        </RadixMenubar.Menu>
      ))}
    </RadixMenubar.Root>
  );
}
