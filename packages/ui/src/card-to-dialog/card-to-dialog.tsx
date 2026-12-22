"use client";

import { shareLayout } from "@kolamui/motion/layout";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Card, CardAction, CardDescription, CardHeader, CardMedia, CardTitle } from "../card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import { Icon } from "../icon";
import { cardToDialogPresets } from "./presets";
import { type CardToDialogProps, cardToDialogStyles } from "./styles";

/** Joins the dialog's window to the card, from inside it. */
function JoinWindow({ id, still }: { id: string; still: boolean }) {
  const inside = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const popup = inside.current?.closest<HTMLElement>("[role=dialog]");
    return popup ? shareLayout(id, popup, { anchor: "top", reduced: still }) : undefined;
  }, [id, still]);
  return <span ref={inside} hidden />;
}

/**
 * A card that grows into a dialog with its details, and back into its place when the dialog
 * closes. The whole card opens it, with a click, Enter or Space; focus moves into the dialog,
 * Escape closes it and focus comes back to the card. With reduced motion the dialog fades in and
 * out where it is, and it does so too when the card has gone from the page.
 */
export function CardToDialog(props: CardToDialogProps) {
  const {
    title,
    description,
    media,
    children,
    actions,
    size = "md",
    hint = true,
    open,
    defaultOpen = false,
    onOpenChange,
    className,
    ref,
    ...rest
  } = withPreset<CardToDialogProps>(props, cardToDialogPresets);
  const card = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const still = useStill(card);
  const [own, setOwn] = useState(defaultOpen);
  const styles = cardToDialogStyles();

  useLayoutEffect(
    () =>
      card.current ? shareLayout(id, card.current, { anchor: "top", reduced: still }) : undefined,
    [id, still],
  );

  return (
    <Dialog
      open={open ?? own}
      onOpenChange={(next) => {
        setOwn(next);
        onOpenChange?.(next);
      }}
      size={size}
      // The card grows into the window itself, on a phone too.
      adaptive="dialog"
    >
      <Card
        {...rest}
        ref={shareRef(card, ref)}
        data-card="card-to-dialog"
        data-still={still ? "" : undefined}
        variant="interactive"
        className={styles.root({ className })}
      >
        {media ? <CardMedia>{media}</CardMedia> : null}
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
          {hint ? (
            <CardAction aria-hidden="true">
              <span className={styles.hint()}>
                <Icon name="plus" size="sm" />
              </span>
            </CardAction>
          ) : null}
        </CardHeader>
        <DialogTrigger variant="ghost" aria-label={`Open ${title}`} className={styles.trigger()} />
      </Card>
      <DialogContent className={styles.content({ className: styles.close() })}>
        <JoinWindow id={id} still={still} />
        {media ? <div className={styles.media()}>{media}</div> : null}
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children ? <DialogBody>{children}</DialogBody> : null}
        {actions ? <DialogFooter>{actions}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}
