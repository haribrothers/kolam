"use client";

import { Button } from "@internal/ui/components/button";
import { NavPill } from "@internal/ui/components/nav-pill";
import type { ReactNode } from "react";
import type { ControlValues } from "@/lib/live-playground/controls";
import * as content from "@/lib/nav-content";

/** The navigation and pointer effects as their playgrounds show them, each on a made-up site. */

const { photo } = content;

/** The house's mark: a pot under a banyan leaf. */
export function HouseMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 21V9M12 9c0-4 3-6.5 8-6.5C20 7.500 17 9.500 12 9.500M12 13C12 9.500 9.500 7.500 4 7.500 4 11.500 7 13.500 12 13.500M7 21h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A page's opening picture with the site's header over it. */
function HouseHero({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-96 w-full max-w-3xl flex-col items-center overflow-hidden rounded-card p-4">
      <img
        src={photo(content.house.image)}
        alt={content.house.alt}
        className="absolute inset-0 size-full object-cover"
      />
      <div className="relative flex w-full justify-center">{children}</div>
      <div className="relative mt-auto flex w-full items-center gap-3 rounded-card bg-background/90 p-3 text-foreground">
        <HouseMark className="size-7 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-balance font-semibold text-sm leading-tight">
            {content.house.line}
          </p>
          <p className="m-0 text-muted-foreground text-xs">{content.house.place}</p>
        </div>
        <Button size="sm">{content.house.action}</Button>
      </div>
    </div>
  );
}

export const navSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "nav-pill": (values) => (
    <HouseHero>
      <NavPill
        {...values}
        label="Banyan House"
        links={content.pages}
        onPick={(_, event) => event.preventDefault()}
      />
    </HouseHero>
  ),
};
