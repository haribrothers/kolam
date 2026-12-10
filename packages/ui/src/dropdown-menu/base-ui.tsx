"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Menu } from "@base-ui/react/menu";
import { type MouseEvent, useContext } from "react";
import { Kbd } from "../kbd";
import {
  ariaShortcut,
  type DropdownMenuCheckboxItemProps,
  type DropdownMenuGroupProps,
  type DropdownMenuItemProps,
  type DropdownMenuProps,
  type DropdownMenuRadioGroupProps,
  type DropdownMenuRadioItemProps,
  type DropdownMenuSeparatorProps,
  type DropdownMenuSubProps,
  dropdownMenuStyles,
  MenuContainerContext,
  MenuKindContext,
  shortcutKeys,
  useApplePlatform,
} from "./styles";

const styles = dropdownMenuStyles();

/**
 * A list of actions opened from a button. Enter, Space or Down on the trigger opens it with focus
 * on the first item. Under 640 px it opens as a drawer from the bottom.
 */
export function DropdownMenu({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  align = "start",
  side = "bottom",
  container,
  modal = true,
  className,
  children,
}: DropdownMenuProps) {
  // Popups render at the end of the page, so they take the reading direction along.
  const direction = useDirection();
  return (
    <Menu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      modal={modal}
    >
      <Menu.Trigger render={trigger} data-slot="dropdown-menu-trigger" />
      <Menu.Portal container={container ?? undefined}>
        <Menu.Positioner
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          className={styles.positioner({ class: styles.drawerPositioner() })}
        >
          <Menu.Popup
            dir={direction}
            data-slot="dropdown-menu-popup"
            className={styles.popup({
              class: [styles.drawerPopup(), "max-h-(--available-height)", className],
            })}
          >
            <MenuKindContext value="dropdown">
              <MenuContainerContext value={container}>{children}</MenuContainerContext>
            </MenuKindContext>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** One action. With `href` it is a link. */
export function DropdownMenuItem({
  children,
  icon,
  shortcut,
  variant = "default",
  disabled,
  href,
  label,
  className,
  onClick,
}: DropdownMenuItemProps & {
  /** Runs when the item is chosen, by pointer or keyboard. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}) {
  const apple = useApplePlatform();
  const destructive = variant === "destructive";
  const itemClass = styles.item({ class: [destructive && styles.destructive(), className] });
  const content = (
    <>
      {icon ? (
        <span className={styles.icon({ class: destructive && styles.destructiveIcon() })}>
          {icon}
        </span>
      ) : null}
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </>
  );
  const keyshortcuts = shortcut ? ariaShortcut(shortcut, apple) : undefined;
  if (href) {
    return (
      <Menu.LinkItem
        href={href}
        label={label}
        onClick={onClick}
        aria-keyshortcuts={keyshortcuts}
        data-slot="dropdown-menu-item"
        className={itemClass}
      >
        {content}
      </Menu.LinkItem>
    );
  }
  if (disabled) {
    // Arrows and typing skip a disabled item, as they do under Radix, so it stays out of the
    // menu's focus list and only announces itself as unavailable.
    return (
      <div
        role="menuitem"
        aria-disabled="true"
        tabIndex={-1}
        data-disabled=""
        data-slot="dropdown-menu-item"
        data-variant={variant}
        className={itemClass}
      >
        {content}
      </div>
    );
  }
  return (
    <Menu.Item
      label={label}
      onClick={onClick}
      aria-keyshortcuts={keyshortcuts}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={itemClass}
    >
      {content}
    </Menu.Item>
  );
}

/** An item that turns an option on or off. The menu stays open when it is chosen. */
export function DropdownMenuCheckboxItem({
  children,
  checked,
  defaultChecked,
  onCheckedChange,
  shortcut,
  disabled,
  label,
  className,
}: DropdownMenuCheckboxItemProps) {
  const apple = useApplePlatform();
  return (
    <Menu.CheckboxItem
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      closeOnClick={false}
      disabled={disabled}
      label={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-checkbox-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Menu.CheckboxItemIndicator className={styles.indicator()}>
        <CheckIcon />
      </Menu.CheckboxItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Menu.CheckboxItem>
  );
}

/** Options where one at a time is chosen. */
export function DropdownMenuRadioGroup({
  value,
  defaultValue,
  onValueChange,
  label,
  children,
}: DropdownMenuRadioGroupProps) {
  const group = (
    <Menu.RadioGroup
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => onValueChange?.(String(next))}
    >
      {children}
    </Menu.RadioGroup>
  );
  if (label == null) return group;
  return (
    <Menu.Group>
      <Menu.GroupLabel className={styles.groupLabel()}>{label}</Menu.GroupLabel>
      {group}
    </Menu.Group>
  );
}

/** One option of a radio group. The menu stays open when it is chosen. */
export function DropdownMenuRadioItem({
  value,
  children,
  shortcut,
  disabled,
  label,
  className,
}: DropdownMenuRadioItemProps) {
  const apple = useApplePlatform();
  return (
    <Menu.RadioItem
      value={value}
      closeOnClick={false}
      disabled={disabled}
      label={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-radio-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Menu.RadioItemIndicator className={styles.indicator()}>
        <DotIcon />
      </Menu.RadioItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Menu.RadioItem>
  );
}

/** Items under a heading. */
export function DropdownMenuGroup({ label, children, className }: DropdownMenuGroupProps) {
  return (
    <Menu.Group className={className}>
      {label != null ? (
        <Menu.GroupLabel className={styles.groupLabel()}>{label}</Menu.GroupLabel>
      ) : null}
      {children}
    </Menu.Group>
  );
}

/** An item that opens a nested menu. Right opens it and Left closes it. */
export function DropdownMenuSub({
  label,
  icon,
  disabled,
  defaultOpen,
  children,
  className,
}: DropdownMenuSubProps) {
  const container = useContext(MenuContainerContext);
  const direction = useDirection();
  return (
    <Menu.SubmenuRoot defaultOpen={defaultOpen}>
      <Menu.SubmenuTrigger
        disabled={disabled}
        data-slot="dropdown-menu-sub-trigger"
        className={styles.item()}
      >
        {icon ? <span className={styles.icon()}>{icon}</span> : null}
        <span className={styles.label()}>{label}</span>
        <span className={styles.chevron()}>
          <ChevronRightIcon />
        </span>
      </Menu.SubmenuTrigger>
      <Menu.Portal container={container ?? undefined}>
        <Menu.Positioner
          sideOffset={6}
          alignOffset={-5}
          collisionPadding={8}
          className={styles.positioner({ class: styles.subLayer() })}
        >
          <Menu.Popup
            dir={direction}
            data-slot="dropdown-menu-sub-popup"
            className={styles.popup({
              class: [styles.subLayer(), "max-h-(--available-height)", className],
            })}
          >
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  );
}

/** A line between items or groups. */
export function DropdownMenuSeparator({ className }: DropdownMenuSeparatorProps) {
  return <Menu.Separator className={styles.separator({ className })} />;
}

/** The keys of a shortcut, each in its own key cap. Screen readers get aria-keyshortcuts instead. */
function Shortcut({ keys }: { keys: string[] }) {
  return (
    <span aria-hidden="true" data-slot="dropdown-menu-shortcut" className={styles.shortcut()}>
      <Kbd keys={keys} />
    </span>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}

function DotIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
