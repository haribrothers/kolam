"use client";

import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";

/**
 * The notice a page shows when its address named something it doesn't have, such as
 * `/themes?theme=zebra`: what it couldn't find and what it shows instead, with Dismiss.
 */
export function AddressNotice({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <div
      role="status"
      data-testid="address-notice"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card bg-foreground px-4 py-3 text-background text-sm"
    >
      <Icon name="info" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{text}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={onDismiss}
        className="text-background hover:bg-background/15 hover:text-background"
      >
        Dismiss
      </Button>
    </div>
  );
}
