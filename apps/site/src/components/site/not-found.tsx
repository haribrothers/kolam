"use client";

import { Button } from "@internal/ui/components/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type NavLink, searchQueryFromPath } from "@/lib/site-nav";
import { BrokenLoopArt } from "./icons";
import { useSearchDialog } from "./search";
import { proseLink } from "./styles";

/** The 404 page: what happened, a search for the missing page and a way home. */
export function NotFound({ popular }: { popular: NavLink[] }) {
  const pathname = usePathname() ?? "/";
  const { openSearch } = useSearchDialog();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-22 text-center">
      <BrokenLoopArt className="size-24" />
      <p className="mt-6 font-mono text-accent-text text-sm">404</p>
      <h1 className="mt-3 font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
        This page isn’t here
      </h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        The link may be old, or the page may have moved. Search the docs or start from the home
        page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => openSearch(searchQueryFromPath(pathname))}>
          Search docs
        </Button>
        <Button size="lg" variant="outline" render={<Link href="/" />}>
          Go to home
        </Button>
      </div>
      <nav aria-label="Popular" className="mt-6">
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-muted-foreground text-sm">
          <span>Popular:</span>
          {popular.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`${proseLink} pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:items-center`}
            >
              {link.label}
            </Link>
          ))}
        </p>
      </nav>
    </main>
  );
}
