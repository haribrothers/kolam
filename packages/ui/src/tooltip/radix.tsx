"use client";

import { Tooltip as RadixTooltip } from "radix-ui";
import { Kbd } from "../kbd";
import {
  shortcutKeys,
  type TooltipProps,
  tooltipStyles,
  triggerElement,
  useWarmTooltip,
} from "./styles";

const styles = tooltipStyles();

/**
 * A short label for an icon button, or a hint with its shortcut. It shows on hover after `delay`
 * and at once on keyboard focus; Esc hides it. A disabled trigger is wrapped so it still shows.
 */
export function Tooltip({
  content,
  shortcut,
  side = "top",
  delay = 600,
  open,
  defaultOpen,
  onOpenChange,
  container,
  className,
  children,
}: TooltipProps) {
  const warm = useWarmTooltip(open, defaultOpen, onOpenChange);
  return (
    <RadixTooltip.Provider delayDuration={delay}>
      <RadixTooltip.Root open={warm.shown} onOpenChange={warm.change}>
        <RadixTooltip.Trigger
          data-slot="tooltip-trigger"
          asChild
          onPointerEnter={warm.onPointerEnter}
        >
          {triggerElement(children, styles.wrapper())}
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal container={container ?? undefined}>
          <RadixTooltip.Content
            data-slot="tooltip"
            data-instant={warm.instant ? "" : undefined}
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className={styles.popup({ className })}
          >
            {content}
            {shortcut ? <Kbd keys={shortcutKeys(shortcut)} className={styles.shortcut()} /> : null}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
