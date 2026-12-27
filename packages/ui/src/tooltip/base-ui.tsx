"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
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
    <BaseTooltip.Root open={warm.shown} onOpenChange={(next) => warm.change(next)}>
      <BaseTooltip.Trigger
        data-slot="tooltip-trigger"
        delay={delay}
        onPointerEnter={warm.onPointerEnter}
        render={triggerElement(children, styles.wrapper())}
      />
      <BaseTooltip.Portal container={container ?? undefined}>
        <BaseTooltip.Positioner
          className={styles.positioner()}
          side={side}
          sideOffset={6}
          collisionPadding={8}
        >
          <BaseTooltip.Popup
            data-slot="tooltip"
            data-instant={warm.instant ? "" : undefined}
            className={styles.popup({ className })}
          >
            {content}
            {shortcut ? <Kbd keys={shortcutKeys(shortcut)} className={styles.shortcut()} /> : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
