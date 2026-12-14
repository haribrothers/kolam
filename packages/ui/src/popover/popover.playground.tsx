"use client";

import { BellIcon } from "../../demo/icons";
import { Popover, PopoverContent, type PopoverProps, PopoverTrigger } from ".";

/** One Popover with exactly the props the docs preview sets. */
export function PopoverPlayground(props: Partial<PopoverProps>) {
  return (
    <Popover {...props}>
      <PopoverTrigger>
        <BellIcon />
        Notifications
      </PopoverTrigger>
      <PopoverContent aria-label="Notifications">
        <ul className="flex flex-col gap-2">
          <li>Meera commented on Acme dashboard</li>
          <li>Ravi invited you to Billing</li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}
