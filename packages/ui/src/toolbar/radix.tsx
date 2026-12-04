"use client";

import { DropdownMenu, Toggle, Toolbar as ToolbarPrimitive } from "radix-ui";
import { createContext, useContext, useState } from "react";
import {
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

/** The pressed values of the surrounding ToolbarToggleGroup, or null outside one. */
const GroupContext = createContext<string[] | null>(null);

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
      className={toolbarStyles({ variant }).root({ className })}
    >
      {children}
      {overflow ? (
        <DropdownMenu.Root
          defaultOpen={defaultOverflowOpen}
          // Reads the hidden toggles' state again each time the menu opens.
          onOpenChange={(open) => open && setOpenCount((n) => n + 1)}
          modal={false}
        >
          <DropdownMenu.Trigger asChild>
            <ToolbarPrimitive.Button
              type="button"
              data-slot="toolbar-more"
              data-overflowed=""
              aria-label="More"
              className={styles.button()}
            >
              <MoreIcon />
            </ToolbarPrimitive.Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal container={container ?? undefined}>
            <DropdownMenu.Content
              data-slot="toolbar-overflow"
              sideOffset={4}
              align="end"
              className={styles.popup()}
            >
              {entries.map((entry, index) =>
                entry.pressed === undefined ? (
                  <DropdownMenu.Item
                    key={`${index}-${entry.label}`}
                    disabled={entry.disabled}
                    onSelect={() => entry.element.click()}
                    className={styles.item()}
                  >
                    {entry.label}
                  </DropdownMenu.Item>
                ) : (
                  <DropdownMenu.CheckboxItem
                    key={`${index}-${entry.label}`}
                    checked={entry.pressed}
                    disabled={entry.disabled}
                    onCheckedChange={() => entry.element.click()}
                    className={styles.item()}
                  >
                    <DropdownMenu.ItemIndicator className={styles.indicator()}>
                      <CheckIcon />
                    </DropdownMenu.ItemIndicator>
                    {entry.label}
                  </DropdownMenu.CheckboxItem>
                ),
              )}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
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
  const group = useContext(GroupContext);
  if (group && value !== undefined) {
    // Radix makes single-mode items radios; they stay toggle buttons with aria-pressed, as on
    // Base UI.
    return (
      <ToolbarPrimitive.ToggleItem
        data-slot="toolbar-toggle"
        value={value}
        type={type ?? "button"}
        {...{ role: undefined, "aria-checked": undefined, "aria-pressed": group.includes(value) }}
        className={styles.button({ className })}
        {...props}
      />
    );
  }
  return (
    <ToolbarPrimitive.Button asChild>
      <Toggle.Root
        data-slot="toolbar-toggle"
        type={type ?? "button"}
        pressed={pressed}
        defaultPressed={defaultPressed}
        onPressedChange={onPressedChange}
        className={styles.button({ className })}
        {...props}
      />
    </ToolbarPrimitive.Button>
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
  const change = (next: string[]) => {
    if (value === undefined) setInner(next);
    onValueChange?.(type === "single" ? (next[0] ?? "") : next);
  };
  const shared = {
    "data-slot": "toolbar-toggle-group",
    role: "group",
    "aria-label": ariaLabel,
    disabled,
    className: styles.group({ className }),
  };
  return (
    <GroupContext value={current}>
      {type === "single" ? (
        <ToolbarPrimitive.ToggleGroup
          {...shared}
          type="single"
          value={current[0] ?? ""}
          onValueChange={(next: string) => change(next ? [next] : [])}
        >
          {children}
        </ToolbarPrimitive.ToggleGroup>
      ) : (
        <ToolbarPrimitive.ToggleGroup
          {...shared}
          type="multiple"
          value={current}
          onValueChange={(next: string[]) => change(next)}
        >
          {children}
        </ToolbarPrimitive.ToggleGroup>
      )}
    </GroupContext>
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
