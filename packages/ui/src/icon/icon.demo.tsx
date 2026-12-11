"use client";

import { Button } from "../button";
import { Icon } from ".";

export function IconDemo() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4 text-foreground">
        <Icon name="calendar" size="sm" />
        <Icon name="calendar" />
        <Icon name="calendar" size="lg" />
        <Icon name="search" size="lg" />
        <Icon name="bell" size="lg" />
        <Icon name="heart" size="lg" label="Favourite" data-testid="icon-labelled" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button startIcon={<Icon name="download" />}>Download</Button>
        <Button variant="outline" size="icon" aria-label="Settings">
          <Icon name="settings" />
        </Button>
      </div>
    </div>
  );
}
