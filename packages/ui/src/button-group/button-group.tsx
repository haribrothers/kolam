"use client";

import { Button } from "../button";
import { DropdownMenu } from "../dropdown-menu";
import { type ButtonGroupMenuProps, type ButtonGroupProps, buttonGroupStyles } from "./styles";

/** Related buttons joined into one control, or a main action with a menu. */
export function ButtonGroup({ orientation, attached, className, ...props }: ButtonGroupProps) {
  return (
    // A div with role="group" is the pattern for a set of buttons; a fieldset is for form fields.
    // biome-ignore lint/a11y/useSemanticElements: see above
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation ?? "horizontal"}
      className={buttonGroupStyles({ orientation, attached, className })}
      {...props}
    />
  );
}

/**
 * The menu half of a split button: a chevron button that opens a menu of related actions. Enter,
 * Space or Down on it opens the menu with focus on the first item.
 */
export function ButtonGroupMenu({
  label,
  variant,
  align = "end",
  defaultOpen,
  container,
  children,
}: ButtonGroupMenuProps) {
  return (
    <DropdownMenu
      align={align}
      defaultOpen={defaultOpen}
      container={container}
      trigger={
        <Button variant={variant} size="icon" aria-label={label}>
          <ChevronDownIcon />
        </Button>
      }
    >
      {children}
    </DropdownMenu>
  );
}

function ChevronDownIcon() {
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
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
