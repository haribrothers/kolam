"use client";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { useContext, useState } from "react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuItem } from "../dropdown-menu";
import { Separator } from "../separator";
import {
  focusEnd,
  overflowEntries,
  type ToolbarButtonProps,
  ToolbarOrientationContext,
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
  const [, setReads] = useState(0);
  // Reads the hidden toggles' state again: each time the menu opens, and after a toggle in it
  // switches, once the toggle has updated.
  const reread = () => setReads((n) => n + 1);
  const entries = overflowEntries(hidden);

  return (
    <ToolbarOrientationContext value={orientation}>
      <ToolbarPrimitive.Root
        ref={rootRef}
        data-slot="toolbar"
        data-float={variant === "floating" ? "" : undefined}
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
          <DropdownMenu
            align="end"
            defaultOpen={defaultOverflowOpen}
            onOpenChange={(open) => open && reread()}
            container={container}
            trigger={
              <ToolbarPrimitive.Button
                data-slot="toolbar-more"
                data-overflowed=""
                aria-label="More"
                className={styles.button()}
              >
                <MoreIcon />
              </ToolbarPrimitive.Button>
            }
          >
            {entries.map((entry, index) =>
              entry.pressed === undefined ? (
                <DropdownMenuItem
                  key={`${index}-${entry.label}`}
                  disabled={entry.disabled}
                  onClick={() => entry.element.click()}
                >
                  {entry.label}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuCheckboxItem
                  key={`${index}-${entry.label}`}
                  checked={entry.pressed}
                  disabled={entry.disabled}
                  onCheckedChange={() => {
                    entry.element.click();
                    setTimeout(reread);
                  }}
                >
                  {entry.label}
                </DropdownMenuCheckboxItem>
              ),
            )}
          </DropdownMenu>
        ) : null}
      </ToolbarPrimitive.Root>
    </ToolbarOrientationContext>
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
  const orientation = useContext(ToolbarOrientationContext);
  return (
    <Separator
      decorative={false}
      orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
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
