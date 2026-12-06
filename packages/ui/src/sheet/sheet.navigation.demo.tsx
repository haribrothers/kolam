"use client";

import { useState } from "react";
import {
  ChartIcon,
  HomeIcon,
  InboxIcon,
  MenuIcon,
  SettingsIcon,
  UsersIcon,
} from "../../demo/icons";
import { Avatar } from "../avatar";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from ".";

const links = [
  { name: "Home", icon: <HomeIcon /> },
  { name: "Inbox", icon: <InboxIcon /> },
  { name: "Reports", icon: <ChartIcon /> },
  { name: "Members", icon: <UsersIcon /> },
  { name: "Settings", icon: <SettingsIcon /> },
];

export function SheetNavigationDemo() {
  const [open, setOpen] = useState(true);
  const [current, setCurrent] = useState("Inbox");
  return (
    <Sheet side="left" open={open} onOpenChange={setOpen}>
      <SheetTrigger size="icon" aria-label="Open navigation">
        <MenuIcon />
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Acme</SheetTitle>
        </SheetHeader>
        <SheetBody className="pt-1">
          <nav aria-label="Main" className="flex flex-col gap-1">
            {links.map(({ name, icon }) => (
              // Following a link closes the sheet, so the page behind is in view again.
              <a
                key={name}
                href={`#${name.toLowerCase()}`}
                aria-current={current === name ? "page" : undefined}
                className="flex min-h-touch-min items-center gap-3 rounded-control px-3 outline-none hover:bg-hover focus-visible:shadow-focus-ring aria-[current=page]:bg-muted aria-[current=page]:font-medium [&_svg]:size-icon-md"
                onClick={() => {
                  setCurrent(name);
                  setOpen(false);
                }}
              >
                {icon}
                {name}
              </a>
            ))}
          </nav>
        </SheetBody>
        <SheetFooter className="flex-row items-center justify-start gap-3 sm:justify-start">
          <Avatar size="md" name="Vikram Rao" />
          <div className="min-w-0">
            <p className="truncate font-medium">Vikram Rao</p>
            <p className="truncate text-muted-foreground text-xs">vikram@acme.example</p>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
