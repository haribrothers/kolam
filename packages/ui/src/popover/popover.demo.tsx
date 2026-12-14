"use client";

import { BellIcon, CopyIcon, LinkIcon, StarIcon } from "../../demo/icons";
import { Input } from "../input";
import { Popover, PopoverContent, type PopoverProps, PopoverTrigger } from ".";

export function ShareContent() {
  return (
    <div className="flex flex-col gap-2">
      <p id="popover-share-heading">Anyone with the link can view</p>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          size="sm"
          defaultValue="kolam.dev/p/7c1"
          aria-labelledby="popover-share-heading"
        />
        <button
          type="button"
          aria-label="Copy link"
          className="inline-flex size-control-sm shrink-0 items-center justify-center rounded-control border border-input bg-surface outline-none hover:bg-hover focus-visible:shadow-focus-ring [&_svg]:size-icon-sm"
        >
          <CopyIcon />
        </button>
      </div>
    </div>
  );
}

export function PopoverDemo(preview: Partial<PopoverProps>) {
  return (
    <div className="flex max-w-xl flex-col gap-10">
      <div className="flex flex-wrap items-center gap-4 pt-16">
        <Popover arrow>
          <PopoverTrigger>
            <LinkIcon />
            Share
          </PopoverTrigger>
          <PopoverContent aria-label="Share">
            <ShareContent />
          </PopoverContent>
        </Popover>

        <Popover side="top" arrow>
          <PopoverTrigger size="icon" aria-label="Pin">
            <StarIcon />
          </PopoverTrigger>
          <PopoverContent aria-label="Pinned">
            <p>Pinned to the sidebar</p>
          </PopoverContent>
        </Popover>
      </div>

      <p className="text-muted-foreground text-sm">
        Near the bottom of the screen, a popover opens above its trigger.
      </p>
      <div className="flex justify-start">
        <Popover {...preview}>
          <PopoverTrigger>
            <BellIcon />
            Notifications
          </PopoverTrigger>
          <PopoverContent aria-label="Notifications">
            <ul className="flex flex-col gap-2">
              <li>Meera commented on Acme dashboard</li>
              <li>Ravi invited you to Billing</li>
              <li>Your export is ready</li>
            </ul>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
