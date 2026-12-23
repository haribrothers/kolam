"use client";

import type { ReactNode } from "react";
import { Avatar } from "../../../src/avatar";
import { useAddress } from "./blog-app";
import { author, pages } from "./site";
import { SubscribeButton } from "./subscribe";

const linkStyles =
  "inline-flex min-h-9 items-center rounded-badge px-2.5 text-muted-foreground no-underline outline-none transition-colors duration-(--duration-fast) ease-standard hover:text-foreground focus-visible:shadow-focus-ring aria-[current]:font-semibold aria-[current]:text-foreground pointer-coarse:min-h-touch-min";

/** The accent fill with its own text colour, for the author's initials. */
export const authorAvatar =
  "[&_[data-slot=avatar-fallback]]:bg-accent! [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-accent-foreground!";

/** What every page has: a skip link, the header, and the footer. */
export function SiteFrame({
  currentPath,
  children,
}: {
  /** The address of the page being shown, so its link in the header is marked. */
  currentPath: string;
  children: ReactNode;
}) {
  const address = useAddress();
  return (
    <div className="flex min-h-dvh flex-col bg-background px-4 text-foreground sm:px-6">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed! focus:start-4 focus:top-3 focus:z-(--z-modal) focus:rounded-control focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:text-sm focus:shadow-focus-ring focus:outline-none"
      >
        Skip to content
      </a>
      <header className="mx-auto flex w-full max-w-page flex-wrap items-center gap-x-6 gap-y-1 pt-4 pb-3 sm:pb-5">
        <a
          href={address("/")}
          className="flex items-center gap-2.5 rounded-badge font-semibold text-base text-foreground no-underline outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
        >
          <span aria-hidden="true" className="flex">
            <Avatar name={author.name} className={authorAvatar} />
          </span>
          {author.name}
        </a>
        {/* On a phone the links have a row of their own under the name. */}
        <nav aria-label="Main" className="max-sm:order-last max-sm:w-full sm:ms-auto">
          <ul className="flex text-sm max-sm:-mx-2.5">
            {pages.map(({ label, href }) => {
              const writing = href === "/" && currentPath.startsWith("/posts/");
              return (
                <li key={href}>
                  <a
                    href={address(href)}
                    aria-current={href === currentPath ? "page" : writing ? "true" : undefined}
                    className={linkStyles}
                  >
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="max-sm:ms-auto">
          <SubscribeButton />
        </div>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-page flex-1 pt-3 pb-20 outline-none"
      >
        {children}
      </main>
      <footer className="mx-auto w-full max-w-page border-border border-t py-6 text-muted-foreground text-xs">
        © 2026 {author.name}
      </footer>
    </div>
  );
}
