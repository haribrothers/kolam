"use client";

import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { dropdownMenuStyles, MenuContainerContext, MenuKindContext } from "../dropdown-menu";
import { type ContextMenuProps, contextMenuStyles, openFromKeyboard } from "./styles";

const menu = dropdownMenuStyles();
const styles = contextMenuStyles();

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
  ...props
}: ContextMenuProps) {
  return (
    <BaseContextMenu.Root onOpenChange={(next) => onOpenChange?.(next)}>
      <BaseContextMenu.Trigger
        data-slot="context-menu-area"
        className={styles.area({ className })}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          openFromKeyboard(event);
        }}
        {...props}
      >
        {children}
      </BaseContextMenu.Trigger>
      <BaseContextMenu.Portal container={container ?? undefined}>
        <BaseContextMenu.Positioner collisionPadding={8} className={menu.positioner()}>
          <BaseContextMenu.Popup
            data-slot="context-menu-popup"
            className={menu.popup({ class: "max-h-(--available-height)" })}
          >
            <MenuKindContext value="context">
              <MenuContainerContext value={container}>{items}</MenuContainerContext>
            </MenuKindContext>
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}
