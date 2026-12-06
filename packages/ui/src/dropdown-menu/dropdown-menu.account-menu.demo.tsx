"use client";

import { ChevronDownIcon, SettingsIcon, UsersIcon } from "../../demo/icons";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator } from ".";

export function DropdownMenuAccountMenuDemo() {
  return (
    <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-card border border-border bg-surface p-2 ps-4">
      <p className="font-medium">Acme</p>
      <DropdownMenu
        align="end"
        trigger={
          <Button variant="ghost" endIcon={<ChevronDownIcon />}>
            <Avatar size="sm" name="Vikram Rao" />
            Vikram Rao
          </Button>
        }
      >
        <DropdownMenuGroup label="vikram@acme.example">
          <DropdownMenuItem href="#settings" icon={<SettingsIcon />} shortcut="Mod+,">
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem href="#members" icon={<UsersIcon />}>
            Invite members
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem href="#help">Help and support</DropdownMenuItem>
        <DropdownMenuItem href="#sign-out">Sign out</DropdownMenuItem>
      </DropdownMenu>
    </div>
  );
}
