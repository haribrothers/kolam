"use client";

import { ContextMenu, Menubar, DropdownMenu as RadixDropdownMenu } from "radix-ui";
import { useContext, useEffect, useId, useRef, useState } from "react";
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

// Radix gives each kind of menu its own parts with the same names; the items pick the parts of
// the menu they sit in, so dropdown, context and bar menus share one set of items.
const kinds = { dropdown: RadixDropdownMenu, context: ContextMenu, menubar: Menubar };
function useParts() {
  return kinds[useContext(MenuKindContext)] as unknown as typeof RadixDropdownMenu;
}

// Radix places its popup inside a positioned wrapper it styles inline, so the phone drawer
// overrides that wrapper: under 640 px the menu docks to the bottom of the screen.
const drawerRule =
  '@media (max-width: 639px){[data-radix-popper-content-wrapper]:has(>[data-slot="dropdown-menu-popup"]){position:fixed!important;inset:auto 0 0 0!important;transform:none!important;min-width:0!important}}';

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
  return (
    <RadixDropdownMenu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      modal={modal}
    >
      <RadixDropdownMenu.Trigger asChild data-slot="dropdown-menu-trigger">
        {trigger}
      </RadixDropdownMenu.Trigger>
      <RadixDropdownMenu.Portal container={container ?? undefined}>
        <RadixDropdownMenu.Content
          data-slot="dropdown-menu-popup"
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          className={styles.popup({
            class: [
              styles.drawerPopup(),
              "max-h-(--radix-dropdown-menu-content-available-height)",
              className,
            ],
          })}
        >
          <style href="kolam-dropdown-menu-drawer" precedence="default">
            {drawerRule}
          </style>
          <MenuKindContext value="dropdown">
            <MenuContainerContext value={container}>{children}</MenuContainerContext>
          </MenuKindContext>
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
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
  onSelect,
}: DropdownMenuItemProps & {
  /** Runs when the item is chosen, by pointer or keyboard. Call `preventDefault` to keep it open. */
  onSelect?: (event: Event) => void;
}) {
  const Parts = useParts();
  const apple = useApplePlatform();
  const destructive = variant === "destructive";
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
  return (
    <Parts.Item
      asChild={href !== undefined}
      disabled={href === undefined ? disabled : undefined}
      textValue={label}
      onSelect={onSelect}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={styles.item({ class: [destructive && styles.destructive(), className] })}
    >
      {href !== undefined ? <a href={href}>{content}</a> : content}
    </Parts.Item>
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
  const Parts = useParts();
  const apple = useApplePlatform();
  const [inner, setInner] = useControllable(checked, defaultChecked ?? false, onCheckedChange);
  return (
    <Parts.CheckboxItem
      checked={inner}
      onCheckedChange={(next) => setInner(next === true)}
      onSelect={(event) => event.preventDefault()}
      disabled={disabled}
      textValue={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-checkbox-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Parts.ItemIndicator className={styles.indicator()}>
        <CheckIcon />
      </Parts.ItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Parts.CheckboxItem>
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
  const Parts = useParts();
  const labelId = useId();
  const [inner, setInner] = useControllable(value, defaultValue ?? "", onValueChange);
  return (
    <Parts.RadioGroup
      value={inner}
      onValueChange={setInner}
      aria-labelledby={label != null ? labelId : undefined}
    >
      {label != null ? (
        <Parts.Label id={labelId} className={styles.groupLabel()}>
          {label}
        </Parts.Label>
      ) : null}
      {children}
    </Parts.RadioGroup>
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
  const Parts = useParts();
  const apple = useApplePlatform();
  return (
    <Parts.RadioItem
      value={value}
      onSelect={(event) => event.preventDefault()}
      disabled={disabled}
      textValue={label}
      aria-keyshortcuts={shortcut ? ariaShortcut(shortcut, apple) : undefined}
      data-slot="dropdown-menu-radio-item"
      className={styles.item({ class: [styles.checkable(), className] })}
    >
      <Parts.ItemIndicator className={styles.indicator()}>
        <DotIcon />
      </Parts.ItemIndicator>
      <span className={styles.label()}>{children}</span>
      {shortcut ? <Shortcut keys={shortcutKeys(shortcut)} /> : null}
    </Parts.RadioItem>
  );
}

/** Items under a heading. */
export function DropdownMenuGroup({ label, children, className }: DropdownMenuGroupProps) {
  const Parts = useParts();
  const labelId = useId();
  return (
    <Parts.Group className={className} aria-labelledby={label != null ? labelId : undefined}>
      {label != null ? (
        <Parts.Label id={labelId} className={styles.groupLabel()}>
          {label}
        </Parts.Label>
      ) : null}
      {children}
    </Parts.Group>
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
  const Parts = useParts();
  const container = useContext(MenuContainerContext);
  // A submenu open at first stays open while the menus around it take focus as they mount;
  // after that, focus moving elsewhere closes it as usual.
  const mounted = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      mounted.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Parts.Sub defaultOpen={defaultOpen}>
      <Parts.SubTrigger
        disabled={disabled}
        data-slot="dropdown-menu-sub-trigger"
        className={styles.item()}
      >
        {icon ? <span className={styles.icon()}>{icon}</span> : null}
        <span className={styles.label()}>{label}</span>
        <span className={styles.chevron()}>
          <ChevronRightIcon />
        </span>
      </Parts.SubTrigger>
      <Parts.Portal container={container ?? undefined}>
        <Parts.SubContent
          data-slot="dropdown-menu-sub-popup"
          onFocusOutside={(event) => {
            if (!mounted.current) event.preventDefault();
          }}
          sideOffset={6}
          alignOffset={-5}
          collisionPadding={8}
          className={styles.popup({
            class: [
              styles.subLayer(),
              "max-h-(--radix-dropdown-menu-content-available-height)",
              className,
            ],
          })}
        >
          {children}
        </Parts.SubContent>
      </Parts.Portal>
    </Parts.Sub>
  );
}

/** A line between items or groups. */
export function DropdownMenuSeparator({ className }: DropdownMenuSeparatorProps) {
  const Parts = useParts();
  return <Parts.Separator className={styles.separator({ className })} />;
}

/** A value that is either controlled from outside or kept here, with its change callback. */
function useControllable<T>(
  value: T | undefined,
  initial: T,
  onChange: ((next: T) => void) | undefined,
) {
  const [inner, setInner] = useState(initial);
  const current = value === undefined ? inner : value;
  const set = (next: T) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [current, set] as const;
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
