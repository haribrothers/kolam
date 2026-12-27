"use client";

import type { FormEvent, MouseEvent, ReactNode } from "react";

export interface AppLinksProps {
  /** Your router's own way to open a page: called with its path, search and hash. */
  navigate: (href: string) => void;
  /**
   * Where the app starts, such as `/shop`. Links outside it load as they always do, and `navigate`
   * gets the path without it.
   */
  base?: string;
  children?: ReactNode;
}

/** The part of an address inside the app, or nothing for one that leads out of it. */
function inside(url: URL, base: string): string | undefined {
  if (url.origin !== window.location.origin) return undefined;
  const root = base.replace(/\/$/, "");
  if (url.pathname !== root && !url.pathname.startsWith(`${root}/`)) return undefined;
  return `${url.pathname.slice(root.length) || "/"}${url.search}${url.hash}`;
}

/**
 * Blocks link with plain `<a href>`s and search with plain forms, so they work with any router.
 * Around them, this hands a click on a link of the app, and a search, to the router: the page
 * changes without loading again. A new tab, a download, an address elsewhere and anything the
 * block handles itself stay as they are.
 */
export function AppLinks({ navigate, base = "", children }: AppLinksProps) {
  const follow = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    // A link to a place on this page is the browser's to follow.
    if (link.getAttribute("href")?.startsWith("#")) return;
    const href = inside(new URL(link.href), base);
    if (href === undefined) return;
    event.preventDefault();
    navigate(href);
  };
  const search = (event: FormEvent) => {
    const form = event.target as HTMLFormElement;
    if (event.defaultPrevented || form.method !== "get" || !form.hasAttribute("action")) return;
    const url = new URL(form.action);
    for (const [name, value] of new FormData(form)) {
      if (typeof value === "string" && value) url.searchParams.set(name, value);
    }
    const href = inside(url, base);
    if (href === undefined) return;
    event.preventDefault();
    navigate(href);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears its links' own events
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click
    <div className="contents" onClick={follow} onSubmit={search}>
      {children}
    </div>
  );
}
