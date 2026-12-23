"use client";

import { Button } from "@internal/ui/components/button";
import { useHideOnScroll } from "@internal/ui/components/hide-on-scroll";
import { Icon } from "@internal/ui/components/icon";
import { LogoLight } from "@internal/ui/components/logo-light";
import { MagnifyBar } from "@internal/ui/components/magnify-bar";
import { MarqueeMenu } from "@internal/ui/components/marquee-menu";
import { MenuOverlay } from "@internal/ui/components/menu-overlay";
import { NavPill } from "@internal/ui/components/nav-pill";
import { PulliReveal } from "@internal/ui/components/pulli-reveal";
import { PulliTrail } from "@internal/ui/components/pulli-trail";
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

/** The house's seal, bold enough for metal and jelly to be seen in it. */
export function Seal() {
  const { viewBox, lines, dots } = content.seal;
  return (
    <svg viewBox={viewBox} aria-hidden="true" fill="currentColor">
      <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round">
        {lines.map((line) => (
          <path key={line} d={line} />
        ))}
      </g>
      {dots.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="5.5" />
      ))}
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

/** The opening of a page, with the trail over it. */
function OpeningPage({ values }: { values: ControlValues }) {
  const { opening } = content;
  return (
    <section className="relative flex h-96 w-full max-w-3xl flex-col items-center justify-center gap-4 overflow-hidden rounded-card border border-border bg-background p-6 text-center">
      <p className="m-0 text-balance font-semibold text-3xl text-foreground tracking-tight">
        {opening.heading}
      </p>
      <p className="m-0 max-w-xs text-balance text-muted-foreground">{opening.text}</p>
      <Button>{opening.action}</Button>
      <PulliTrail {...values} images={opening.photos} />
    </section>
  );
}

/** A phone-sized page to scroll, whose header or tabs get out of the way. */
export function GuidePage({
  options = {},
  className = "",
}: {
  options?: object;
  className?: string;
}) {
  const { ref } = useHideOnScroll<HTMLElement>(options);
  const { guide, house } = content;
  const below = "edge" in options && options.edge === "bottom";
  const bar = (
    <header
      ref={ref}
      data-slot="hide-on-scroll"
      className={`sticky z-10 mx-3 flex min-h-12 items-center gap-2 rounded-card border border-border bg-surface px-3 text-foreground shadow-md ${below ? "bottom-3 justify-around" : "top-3"}`}
    >
      {below ? (
        (["home", "search", "calendar", "user"] as const).map((icon, i) => (
          <Button
            key={icon}
            size="icon"
            variant="ghost"
            aria-label={["Home", "Search", "Stays", "Account"][i] ?? ""}
          >
            <Icon name={icon} />
          </Button>
        ))
      ) : (
        <>
          <HouseMark />
          <span className="me-auto font-semibold text-sm">{house.name}</span>
          <Button size="sm">{house.action}</Button>
        </>
      )}
    </header>
  );
  return (
    <section
      aria-label="Guide"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls takes focus, so the keyboard can scroll it
      tabIndex={0}
      className={`relative h-96 w-full max-w-md overflow-y-auto overscroll-contain rounded-card border border-border bg-background focus-visible:shadow-focus-ring focus-visible:outline-none ${className}`}
    >
      {below ? null : bar}
      <img
        src={photo(guide.image)}
        alt={guide.alt}
        className={`block h-52 w-full object-cover ${below ? "" : "-mt-12"}`}
      />
      <div className="flex flex-col gap-5 p-5">
        <p className="m-0 font-semibold text-foreground text-xl tracking-tight">{guide.heading}</p>
        {guide.parts.map((part) => (
          <div key={part.title} className="flex flex-col gap-1">
            <p className="m-0 font-medium text-foreground text-sm">{part.title}</p>
            <p className="m-0 text-muted-foreground text-sm leading-relaxed">{part.text}</p>
          </div>
        ))}
      </div>
      {below ? bar : null}
    </section>
  );
}

export const navSamples: Readonly<Record<string, (values: ControlValues) => ReactNode>> = {
  "hide-on-scroll": (values) => <GuidePage options={values} />,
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
  "logo-light": (values) => (
    <section className="flex h-96 w-full max-w-3xl items-center justify-center overflow-hidden rounded-card border border-border bg-background p-6">
      <LogoLight
        {...values}
        svg={<Seal />}
        label={values.text ? undefined : content.house.name}
        className={values.text ? "text-6xl" : "w-60"}
      />
    </section>
  ),
  "pulli-trail": (values) => <OpeningPage values={values} />,
  "pulli-reveal": (values) => (
    // With the scroll trigger there is room above and below, so it can be scrolled into the middle.
    <div className={`w-full max-w-2xl ${values.trigger === "scroll" ? "py-72" : ""}`}>
      <PulliReveal
        {...values}
        src={photo(content.print.image)}
        alt={content.print.alt}
        swapSrc={photo(content.print.next)}
        swapAlt={content.print.nextAlt}
        className="aspect-4/3"
      />
    </div>
  ),
  "zoom-lens": (values) => <JournalPage values={values} />,
};
