"use client";

import { Menu } from "@base-ui/react/menu";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { useState } from "react";
import {
  focusEnd,
  overflowEntries,
  type ToolbarButtonProps,
  type ToolbarProps,
  type ToolbarSeparatorProps,
  type ToolbarToggleGroupProps,
  type ToolbarToggleProps,
  toolbarStyles,
  toValueArray,
  useOverflow,
} from "./styles";

const styles = toolbarStyles();

/**
 * A row of related controls reached as one Tab stop. Arrows move inside, Home and End go to the
 * ends. With `overflow`, items that don't fit move into a "More" menu instead of wrapping.
 */
export function Toolbar({
  "aria-label": ariaLabel,
  orientation = "horizontal",
  overflow = false,
  variant,
  defaultOverflowOpen = false,
  container,
  className,
  children,
}: ToolbarProps) {
  const { rootRef, hidden } = useOverflow(overflow, orientation);
  const [, setOpenCount] = useState(0);
  const entries = overflowEntries(hidden);

  return (
    <ToolbarPrimitive.Root
      ref={rootRef}
      data-slot="toolbar"
      aria-label={ariaLabel}
      orientation={orientation}
      onKeyDown={(event) => {
        const root = rootRef.current;
        if (root && focusEnd(root, event.key, event.target)) event.preventDefault();
      }}
      className={toolbarStyles({ variant }).root({ className })}
    >
      {children}
      {overflow ? (
        <Menu.Root
          defaultOpen={defaultOverflowOpen}
          // Reads the hidden toggles' state again each time the menu opens.
          onOpenChange={(open) => open && setOpenCount((n) => n + 1)}
        >
          <ToolbarPrimitive.Button
            render={<Menu.Trigger />}
            data-slot="toolbar-more"
            data-overflowed=""
            aria-label="More"
            className={styles.button()}
          >
            <MoreIcon />
          </ToolbarPrimitive.Button>
          <Menu.Portal container={container ?? undefined}>
            <Menu.Positioner className="z-(--z-dropdown) outline-none" sideOffset={4} align="end">
              <Menu.Popup data-slot="toolbar-overflow" className={styles.popup()}>
                {entries.map((entry, index) =>
                  entry.pressed === undefined ? (
                    <Menu.Item
                      key={`${index}-${entry.label}`}
                      disabled={entry.disabled}
                      onClick={() => entry.element.click()}
                      className={styles.item()}
                    >
                      {entry.label}
                    </Menu.Item>
                  ) : (
                    <Menu.CheckboxItem
                      key={`${index}-${entry.label}`}
                      checked={entry.pressed}
                      disabled={entry.disabled}
                      closeOnClick
                      onCheckedChange={() => entry.element.click()}
                      className={styles.item()}
                    >
                      <Menu.CheckboxItemIndicator className={styles.indicator()}>
                        <CheckIcon />
                      </Menu.CheckboxItemIndicator>
                      {entry.label}
                    </Menu.CheckboxItem>
                  ),
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ) : null}
    </ToolbarPrimitive.Root>
  );
}

/** A button in a toolbar, 30 px square. Icon-only buttons need an aria-label. */
export function ToolbarButton({ className, type, ...props }: ToolbarButtonProps) {
  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-button"
      type={type ?? "button"}
      className={styles.button({ className })}
      {...props}
    />
  );
}

/** A button that stays on or off, like Bold. Inside a ToolbarToggleGroup, give it a `value`. */
export function ToolbarToggle({
  className,
  type,
  value,
  pressed,
  defaultPressed,
  onPressedChange,
  ...props
}: ToolbarToggleProps) {
  return (
    <ToolbarPrimitive.Button
      render={
        <Toggle
          value={value}
          pressed={pressed}
          defaultPressed={defaultPressed}
          onPressedChange={onPressedChange ? (next) => onPressedChange(next) : undefined}
        />
      }
      data-slot="toolbar-toggle"
      type={type ?? "button"}
      className={styles.button({ className })}
      {...props}
    />
  );
}

/** Toggles that work together, like text alignment. Single mode keeps at most one on. */
export function ToolbarToggleGroup({
  type,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className,
  children,
  "aria-label": ariaLabel,
}: ToolbarToggleGroupProps) {
  const [inner, setInner] = useState<string[]>(() => toValueArray(defaultValue) ?? []);
  const current = toValueArray(value) ?? inner;
  return (
    <ToggleGroup
      data-slot="toolbar-toggle-group"
      aria-label={ariaLabel}
      value={current}
      multiple={type === "multiple"}
      disabled={disabled}
      onValueChange={(next) => {
        if (value === undefined) setInner(next);
        onValueChange?.(type === "single" ? (next[0] ?? "") : next);
      }}
      className={styles.group({ className })}
    >
      {children}
    </ToggleGroup>
  );
}

/** A thin line between groups of items. */
export function ToolbarSeparator({ className }: ToolbarSeparatorProps) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      className={styles.separator({ className })}
    />
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </svg>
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
