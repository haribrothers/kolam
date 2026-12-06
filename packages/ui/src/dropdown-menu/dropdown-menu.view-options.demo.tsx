"use client";

import { useState } from "react";
import { ChevronDownIcon } from "../../demo/icons";
import { Button } from "../button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from ".";

const columns = ["Owner", "Status", "Last updated"];
const sortNames: Record<string, string> = { name: "name", updated: "last updated", owner: "owner" };

export function DropdownMenuViewOptionsDemo() {
  const [shown, setShown] = useState(["Owner", "Last updated"]);
  const [sort, setSort] = useState("updated");
  return (
    <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground text-sm">
        {`${shown.length + 1} columns, sorted by ${sortNames[sort]}`}
      </p>
      {/* Checkbox and radio items keep the menu open, so several can change in one visit. */}
      <DropdownMenu
        align="end"
        trigger={
          <Button variant="outline" endIcon={<ChevronDownIcon />}>
            View
          </Button>
        }
      >
        <DropdownMenuGroup label="Columns">
          {columns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column}
              checked={shown.includes(column)}
              onCheckedChange={(checked) =>
                setShown((current) =>
                  checked ? [...current, column] : current.filter((name) => name !== column),
                )
              }
            >
              {column}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup label="Sort by" value={sort} onValueChange={setSort}>
          <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="updated">Last updated</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenu>
    </div>
  );
}
