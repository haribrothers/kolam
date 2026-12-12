"use client";

import { Button } from "../button";
import { DropdownMenu, DropdownMenuItem, type DropdownMenuProps } from ".";

/** One DropdownMenu with exactly the props the docs preview sets. */
export function DropdownMenuPlayground(props: Partial<DropdownMenuProps>) {
  return (
    <DropdownMenu trigger={<Button variant="outline">Actions</Button>} {...props}>
      <DropdownMenuItem>Rename</DropdownMenuItem>
      <DropdownMenuItem>Duplicate</DropdownMenuItem>
      <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
    </DropdownMenu>
  );
}
