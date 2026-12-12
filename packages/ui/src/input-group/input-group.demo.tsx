"use client";

import { useId } from "react";
import { SearchIcon } from "../../demo/icons";
import { Button } from "../button";
import { InputGroup, type InputGroupProps } from ".";

const kbd = "rounded-xs border border-border px-1 font-mono text-muted-foreground text-xs";

export function InputGroupDemo(preview: Partial<InputGroupProps>) {
  const id = useId();
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-site`} className="font-medium text-sm">
          Website
        </label>
        <InputGroup
          id={`${id}-site`}
          start="https://"
          end=".dev"
          defaultValue="acme"
          {...preview}
        />
      </div>
      <InputGroup
        aria-label="Search docs"
        type="search"
        placeholder="Search docs"
        start={<SearchIcon />}
        end={
          <span aria-hidden="true" className="flex gap-1">
            <kbd className={kbd}>⌘</kbd>
            <kbd className={kbd}>K</kbd>
          </span>
        }
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-invite`} className="font-medium text-sm">
          Invite a teammate
        </label>
        <InputGroup
          id={`${id}-invite`}
          type="email"
          placeholder="maya@acme.dev"
          end={<Button>Invite</Button>}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-price`} className="font-medium text-sm">
          Monthly price
        </label>
        <InputGroup
          id={`${id}-price`}
          inputMode="numeric"
          defaultValue="1,200"
          start="₹"
          end="per month"
          startInName
          endInName
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-bad`} className="font-medium text-sm">
          Custom domain
        </label>
        <InputGroup
          id={`${id}-bad`}
          start="https://"
          defaultValue="acme dev"
          invalid
          aria-describedby={`${id}-bad-error`}
        />
        <p id={`${id}-bad-error`} className="text-danger-text text-xs">
          Use letters, numbers and dashes only
        </p>
      </div>
      <InputGroup aria-label="Small" size="sm" start="@" placeholder="handle" />
      <InputGroup aria-label="Large" size="lg" start="@" placeholder="handle" />
    </div>
  );
}
