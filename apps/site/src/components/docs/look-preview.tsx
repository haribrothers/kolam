"use client";

import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import { Input } from "@internal/ui/components/input";

/**
 * A small screen drawn with the real components in one look: an app header, a card with a field
 * and two buttons, on the look's own ground. It is a picture, so nothing in it takes focus.
 */
export function LookPreview({ look }: { look: string }) {
  return (
    <div
      aria-hidden="true"
      inert
      data-look={look}
      data-testid={`look-preview-${look}`}
      className="relative isolate h-42 overflow-hidden border-border border-b font-sans text-foreground"
      style={{ background: "var(--look-backdrop, var(--background))" }}
    >
      <div
        data-chrome="nearest"
        className="flex h-7.5 items-center gap-2.5 border-border border-b bg-background px-3 text-[0.6875rem]"
      >
        <span className="font-bold">Acme</span>
        <span>Overview</span>
        <span className="text-muted-foreground">Invoices</span>
      </div>
      <div className="absolute inset-x-3.5 top-10">
        <Card padding="sm" className="gap-2">
          <span className="text-[0.6875rem]">Full name</span>
          <Input
            size="sm"
            readOnly
            tabIndex={-1}
            defaultValue="Priya Raman"
            aria-label="Full name"
          />
          <span className="flex justify-end gap-1.5">
            <Button variant="outline" size="sm" tabIndex={-1}>
              Cancel
            </Button>
            <Button size="sm" tabIndex={-1}>
              Save
            </Button>
          </span>
        </Card>
      </div>
    </div>
  );
}
