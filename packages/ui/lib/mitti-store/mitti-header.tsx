"use client";

import { type FormEvent, type MouseEvent, useState } from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { InputGroup } from "../../src/input-group";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../src/sheet";
import { useMittiCart } from "./cart";

export interface MittiLink {
  label: string;
  href: string;
}

/**
 * The header's links: the whole shop, four categories of it (`?category=kitchen`) and the journal.
 * An empty `journalHref` leaves the journal out.
 */
export function mittiLinks(shopHref: string, journalHref: string): MittiLink[] {
  const category = (id: string) => `${shopHref}${shopHref.includes("?") ? "&" : "?"}category=${id}`;
  return [
    { label: "Shop all", href: shopHref },
    { label: "Kitchen", href: category("kitchen") },
    { label: "Textiles", href: category("textiles") },
    { label: "Decor", href: category("decor") },
    { label: "Festive", href: category("festive") },
    ...(journalHref ? [{ label: "Journal", href: journalHref }] : []),
  ];
}

export interface MittiHeaderProps {
  /** Where the logo leads. */
  homeHref: string;
  /** The links beside the logo, and in the menu of a small screen. `mittiLinks` makes them. */
  links: MittiLink[];
  /** The page that shows what was searched: the search goes there as `?q=`. */
  searchHref: string;
  accountHref: string;
  cartHref: string;
  /** The href of the link for the page being shown. */
  currentHref?: string;
  /** The line over the header, from 640 px up. An empty one takes the bar away. */
  announcement?: string;
  /** The search's text, on a page that shows the results as someone types. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Called with a link of the menu before it is followed; `preventDefault` keeps the page. */
  onLinkClick?: (link: MittiLink, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}

/**
 * The shop's header: the logo, links, a search, the account and the cart with its count. Under
 * 1024 px the links move into a menu, and under 640 px the search gets a line of its own. It needs
 * a `MittiCartProvider` above it.
 */
export function MittiHeader({
  homeHref,
  links,
  searchHref,
  accountHref,
  cartHref,
  currentHref,
  announcement = "Free shipping on orders over ₹2,000 · Easy 7-day returns",
  query,
  onQueryChange,
  onLinkClick,
  className,
}: MittiHeaderProps) {
  const search = { action: searchHref, query, onQueryChange };
  return (
    <header
      data-slot="mitti-header"
      className={`border-border border-b bg-background text-foreground ${className ?? ""}`}
    >
      {announcement ? (
        <p className="hidden bg-media-ground px-4 py-2 text-center text-media-foreground text-xs sm:block">
          {announcement}
        </p>
      ) : null}
      <div className="mx-auto flex h-16 max-w-360 items-center gap-1 px-4 sm:gap-2 sm:px-6 lg:px-10">
        <Menu
          links={links}
          currentHref={currentHref}
          accountHref={accountHref}
          onLinkClick={onLinkClick}
        />
        <a
          href={homeHref}
          className="flex min-h-touch-min min-w-touch-min items-center gap-2.5 rounded-control outline-none focus-visible:shadow-focus-ring"
        >
          <Pot />
          <span className="font-semibold text-xl leading-none tracking-tight">mitti</span>
        </a>
        <nav aria-label="Shop" className="ms-4 hidden lg:block">
          <ul className="flex items-center">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  aria-current={link.href === currentHref ? "page" : undefined}
                  onClick={(event) => onLinkClick?.(link, event)}
                  className="flex h-control items-center rounded-control px-2.5 text-muted-foreground text-sm outline-none transition-colors motion-reduce:transition-none duration-(--duration-fast) ease-standard hover:text-foreground focus-visible:shadow-focus-ring aria-[current=page]:font-medium aria-[current=page]:text-foreground pointer-coarse:h-touch-min"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Search
          {...search}
          placeholder="Search mugs, planters…"
          className="ms-auto hidden w-60 sm:block"
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Account"
          className="ms-2 max-sm:hidden [&_svg]:size-5!"
          render={<a href={accountHref} />}
        >
          <Icon name="user" size="lg" />
        </Button>
        <CartButton href={cartHref} />
      </div>
      <Search
        {...search}
        placeholder="Search Mitti"
        className="px-4 pb-3 sm:hidden [&_[data-slot=input-group]]:h-touch-min"
      />
    </header>
  );
}

/** The cart, with how many things are in it once this device's cart has been read. */
function CartButton({ href }: { href: string }) {
  const { count, ready } = useMittiCart();
  const items = `${count} ${count === 1 ? "item" : "items"}`;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={ready ? `Cart, ${items}` : "Cart"}
      className="max-sm:-me-2 max-sm:ms-auto max-sm:size-touch-min [&_svg]:size-5!"
      render={<a href={href} data-mitti-cart="" />}
    >
      <Icon name="cart" size="lg" />
      {count > 0 ? (
        <span
          data-slot="mitti-cart-count"
          aria-hidden="true"
          className="absolute end-0 top-0 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent-text px-1 font-semibold text-[0.6875rem] text-background tabular-nums leading-none"
        >
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Button>
  );
}

interface SearchProps {
  action: string;
  query: string | undefined;
  onQueryChange: ((query: string) => void) | undefined;
  placeholder: string;
  className: string;
}

/** A plain form, so it works on any page; where results show as someone types, it stays there. */
function Search({ action, query, onQueryChange, placeholder, className }: SearchProps) {
  const onSubmit = (event: FormEvent) => {
    if (onQueryChange) event.preventDefault();
  };
  return (
    <search className={className}>
      <form action={action} method="get" onSubmit={onSubmit}>
        <InputGroup
          type="search"
          name="q"
          aria-label="Search Mitti"
          placeholder={placeholder}
          enterKeyHint="search"
          autoComplete="off"
          start={<Icon name="search" />}
          {...(onQueryChange
            ? { value: query ?? "", onChange: (event) => onQueryChange(event.target.value) }
            : { defaultValue: query })}
        />
      </form>
    </search>
  );
}

/** The links of a small screen, in a sheet. */
function Menu({
  links,
  currentHref,
  accountHref,
  onLinkClick,
}: Pick<MittiHeaderProps, "links" | "currentHref" | "accountHref" | "onLinkClick">) {
  const [open, setOpen] = useState(false);
  const row =
    "flex min-h-touch-min items-center gap-3 rounded-control px-3 text-base outline-none hover:bg-hover focus-visible:shadow-focus-ring aria-[current=page]:bg-nav-active aria-[current=page]:font-medium";
  return (
    <Sheet side="left" open={open} onOpenChange={setOpen}>
      <SheetTrigger
        variant="ghost"
        size="icon"
        aria-label="Menu"
        className="-ms-2 max-sm:size-touch-min lg:hidden [&_svg]:size-5!"
      >
        <Icon name="menu" size="lg" />
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Shop Mitti</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <nav aria-label="Menu">
            <ul className="-mx-3 flex flex-col gap-0.5">
              {links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    aria-current={link.href === currentHref ? "page" : undefined}
                    className={row}
                    onClick={(event) => {
                      setOpen(false);
                      onLinkClick?.(link, event);
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li className="mt-2 border-border border-t pt-2">
                <a href={accountHref} className={row} onClick={() => setOpen(false)}>
                  <Icon name="user" size="lg" />
                  Account
                </a>
              </li>
            </ul>
          </nav>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

/** Mitti's mark: a clay pot with one kolam dot. */
function Pot() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="hidden size-6 shrink-0 text-accent-text sm:block"
    >
      <path
        fill="currentColor"
        d="M3 4h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm1.4 6.2h15.2l-1.7 8.6a1.5 1.5 0 0 1-1.5 1.2H7.6a1.5 1.5 0 0 1-1.5-1.2L4.4 10.2Z"
      />
      <circle cx="12" cy="14.6" r="1.6" className="fill-background" />
    </svg>
  );
}
