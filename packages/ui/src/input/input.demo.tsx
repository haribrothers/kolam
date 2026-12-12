"use client";

import { SearchIcon } from "../../demo/icons";
import { Input, type InputProps } from ".";

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs">
      {children}
    </kbd>
  );
}

export function InputDemo(preview: Partial<InputProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-4">
      <Input aria-label="Email" type="email" placeholder="you@company.com" {...preview} />
      <Input
        aria-label="Search"
        type="search"
        placeholder="Search"
        clearable
        defaultValue="Button"
        start={<SearchIcon />}
        end={
          <span aria-hidden="true" className="flex gap-0.5 pe-1">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        }
      />
      <Input aria-label="Password" type="password" defaultValue="correct horse" />
      <Input aria-label="Work email" type="email" defaultValue="maya@" invalid />
      <Input aria-label="Team ID" defaultValue="acme-7c1" disabled />
      <Input aria-label="Small" size="sm" placeholder="Small" />
      <Input aria-label="Medium" size="md" placeholder="Medium" />
      <Input aria-label="Large" size="lg" placeholder="Large" />
    </div>
  );
}
