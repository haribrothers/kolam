"use client";

import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { MagnifyBar } from "@internal/ui/components/magnify-bar";
import { MarqueeMenu } from "@internal/ui/components/marquee-menu";
import { MenuOverlay } from "@internal/ui/components/menu-overlay";
import { NavPill } from "@internal/ui/components/nav-pill";
import { ZoomLens } from "@internal/ui/components/zoom-lens";
import { type ReactNode, useState } from "react";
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

/** A page with the menu's header. The menu opens inside the page's picture, as in a browser. */
function HouseMenu({ values }: { values: ControlValues }) {
  const [page, setPage] = useState<HTMLElement | null>(null);
  const [current, setCurrent] = useState("#rooms");
  return (
    <div
      ref={setPage}
      className="relative h-112 w-full max-w-3xl overflow-hidden rounded-card bg-background-sunken"
    >
      <img
        src={photo(content.house.image)}
        alt={content.house.alt}
        className="absolute inset-0 size-full object-cover"
      />
      <div className="relative p-3">
        <MenuOverlay
          {...values}
          label="Banyan House"
          links={content.sections}
          current={current}
          onPick={(link, event) => {
            event.preventDefault();
            setCurrent(link.href);
          }}
          logo={
            <span className="flex items-center gap-2 font-semibold text-sm">
              <HouseMark />
              {content.house.name}
            </span>
          }
          footer={`${content.house.place} · ${content.house.phone}`}
          container={page}
        />
      </div>
    </div>
  );
}

/** A front desk's screen: the guest book's parts as text, and the apps on a bar. */
function FrontDesk({ values }: { values: ControlValues }) {
  const [open, setOpen] = useState<readonly string[]>(["Arrivals"]);
  const [part, setPart] = useState("#breakfast");
  const upright = values.orientation === "vertical";
  return (
    <div
      className={`relative flex h-96 w-full max-w-3xl gap-6 rounded-card p-5 sm:h-112 ${upright ? "flex-row-reverse items-center justify-between" : "flex-col justify-between"}`}
    >
      <img
        src={photo("mountains")}
        alt="A rocky peak above a mountain path"
        className="absolute inset-y-0 start-0 size-full rounded-card object-cover max-sm:-start-2 max-sm:max-w-none max-sm:w-[calc(100%+var(--space-4))]"
      />
      <div className="relative w-fit self-start rounded-card bg-surface p-4 shadow-sm">
        <p className="caption m-0 mb-1 text-muted-foreground">Guest book</p>
        <MagnifyBar
          {...values}
          label="Guest book"
          items={content.chapters.map((chapter) => ({ ...chapter, active: chapter.href === part }))}
          onPick={(item, event) => {
            event.preventDefault();
            setPart(item.href ?? part);
          }}
        />
      </div>
      <div className="relative self-center">
        <MagnifyBar
          {...values}
          label="Front desk"
          items={content.apps.map(({ icon, ...app }) => ({
            ...app,
            icon: <Icon name={icon} />,
            active: open.includes(app.label),
            onSelect: () =>
              setOpen((now) =>
                now.includes(app.label)
                  ? now.filter((name) => name !== app.label)
                  : [...now, app.label],
              ),
          }))}
        />
      </div>
    </div>
  );
}

/** A journal: a photo to look into, or a page with the glass on it. */
function JournalPage({ values }: { values: ControlValues }) {
  const { story } = content;
  if (values.style !== "glass") {
    return (
      <figure className="m-0 flex w-full max-w-2xl flex-col gap-3">
        <ZoomLens
          {...values}
          src={photo(story.image)}
          alt={story.alt}
          className="overflow-hidden rounded-card"
        />
        <figcaption className="caption text-muted-foreground">{story.caption}</figcaption>
      </figure>
    );
  }
  return (
    <ZoomLens {...values} rest={[0.6, 0.62]} className="w-full max-w-2xl rounded-card">
      <article className="flex flex-col gap-4 rounded-card bg-surface p-5 text-foreground shadow-sm">
        <img
          src={photo(story.picture)}
          alt={story.pictureAlt}
          className="block h-36 w-full rounded-control object-cover"
        />
        <p className="m-0 font-semibold text-xl tracking-tight">{story.heading}</p>
        <p className="m-0 text-base leading-relaxed">{story.text}</p>
        <a href="#story" className="w-fit font-medium text-accent-text underline">
          {story.more}
        </a>
      </article>
    </ZoomLens>
  );
}

export const navSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "magnify-bar": (values) => <FrontDesk values={values} />,
  "marquee-menu": (values) => (
    <div className="w-full max-w-3xl">
      <MarqueeMenu
        {...values}
        label="Banyan House"
        items={content.rows}
        onPick={(_, event) => event.preventDefault()}
      />
    </div>
  ),
  "menu-overlay": (values) => <HouseMenu values={values} />,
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
  "zoom-lens": (values) => <JournalPage values={values} />,
};
