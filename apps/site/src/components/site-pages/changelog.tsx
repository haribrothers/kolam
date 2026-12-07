"use client";

import { Alert } from "@internal/ui/components/alert";
import { Badge, type BadgeProps } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { EmptyState } from "@internal/ui/components/empty-state";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLinkIcon, RssIcon } from "@/components/site/icons";
import { proseLink } from "@/components/site/styles";
import {
  type AreaChip,
  areaChips,
  areaFromQuery,
  areaQuery,
  type ChangelogKind,
  type ChangelogRelease,
  changelogFeedPath,
  changelogKinds,
  filterReleases,
  inlineParts,
  isLinkable,
  isSitePath,
  pageSizeFor,
  releaseAnchor,
  releasesPerPage,
} from "@/lib/changelog";
import { repositoryUrl } from "@/lib/site-nav";
import { FilterChips } from "./filter-chips";
import { InlineCode, PageHeading } from "./page-heading";

const kindBadge: Record<ChangelogKind, NonNullable<BadgeProps["variant"]>> = {
  new: "success",
  improved: "info",
  fixed: "secondary",
  breaking: "danger",
};

const dateFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
};

const formatDate = (date: string, locale?: string | readonly string[]) =>
  new Intl.DateTimeFormat(locale as string | string[] | undefined, dateFormat).format(
    new Date(`${date}T00:00:00Z`),
  );

/** A release date: written in English when the page is built, then in the reader's own locale. */
function ReleaseDate({ date }: { date: string }) {
  const [text, setText] = useState(() => formatDate(date, "en-GB"));
  useEffect(() => {
    setText(formatDate(date, navigator.languages));
  }, [date]);
  return (
    <time dateTime={date} className="text-muted-foreground text-sm">
      {text}
    </time>
  );
}

/** An entry's or a note's text, with its `code` and links. */
function InlineText({ text }: { text: string }) {
  return (
    <>
      {inlineParts(text).map((part, index) => {
        const key = `${index}-${part.type}`;
        if (part.type === "code") return <InlineCode key={key}>{part.text}</InlineCode>;
        if (part.type === "link") {
          if (!isLinkable(part.href)) return part.text;
          return isSitePath(part.href) ? (
            <Link key={key} href={part.href} className={proseLink}>
              {part.text}
            </Link>
          ) : (
            <a key={key} href={part.href} className={proseLink}>
              {part.text}
            </a>
          );
        }
        return part.text;
      })}
    </>
  );
}

function ReleaseSection({ release }: { release: ChangelogRelease }) {
  const anchor = releaseAnchor(release.version);
  const titleId = `${anchor}-title`;
  return (
    <article
      id={anchor}
      aria-labelledby={titleId}
      data-testid="release"
      className="grid scroll-mt-24 gap-x-10 gap-y-4 border-border border-t py-8 md:grid-cols-[9rem_minmax(0,1fr)]"
    >
      <div className="flex items-baseline gap-3 md:flex-col md:gap-1">
        <a
          href={`#${anchor}`}
          className={`inline-flex items-center rounded-badge font-mono text-foreground text-sm pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min hover:underline ${focusRing}`}
        >
          <span className="sr-only">Version </span>
          {release.version}
        </a>
        <ReleaseDate date={release.date} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <h2 id={titleId} className="font-semibold text-foreground text-xl tracking-tight">
          {release.title}
        </h2>
        <ul className="flex flex-col gap-2.5">
          {release.entries.map((entry) => (
            <li
              key={`${entry.type}-${entry.area}-${entry.text}`}
              data-area={entry.area}
              className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-baseline gap-3 text-foreground text-sm leading-relaxed sm:text-base"
            >
              <Badge variant={kindBadge[entry.type]} className="w-full justify-center">
                {changelogKinds[entry.type]}
              </Badge>
              <span className="min-w-0">
                <InlineText text={entry.text} />
              </span>
            </li>
          ))}
        </ul>
        {release.breaking ? (
          <Alert variant="danger" title="Breaking change">
            <InlineText text={release.breaking} />
          </Alert>
        ) : null}
      </div>
    </article>
  );
}

/**
 * The changelog: its heading with the feed and GitHub links, the area chips and the releases, ten
 * at a time. The chosen area is kept in the URL as `?area=`, and a link to one release opens with
 * that release on the page.
 */
export function Changelog({ releases }: { releases: ChangelogRelease[] }) {
  const chips = useMemo(() => areaChips(releases), [releases]);
  const [area, setArea] = useState<AreaChip["id"]>("all");
  const [count, setCount] = useState(releasesPerPage);

  useEffect(() => {
    const wanted = areaFromQuery(new URLSearchParams(window.location.search).get("area"), chips);
    setArea(wanted);
    const anchor = decodeURIComponent(window.location.hash.slice(1));
    if (!anchor) return;
    setCount(pageSizeFor(filterReleases(releases, wanted), anchor));
    // The release may be past the first page, so the browser couldn't scroll to it on its own.
    requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
  }, [chips, releases]);

  const matching = useMemo(() => filterReleases(releases, area), [releases, area]);
  const shown = matching.slice(0, count);

  const pickArea = (next: AreaChip["id"]) => {
    setArea(next);
    setCount(releasesPerPage);
    window.history.replaceState(null, "", `${window.location.pathname}${areaQuery(next)}`);
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Changelog"
        lead={
          <>
            What’s new in Kolam UI, the CLI and Studio. Run{" "}
            <InlineCode>npx kolamui diff</InlineCode> to see which of your components have updates.
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              render={<a href={changelogFeedPath} />}
              startIcon={<RssIcon />}
            >
              RSS
            </Button>
            <Button
              variant="ghost"
              render={<a href={`${repositoryUrl}/releases`} />}
              endIcon={<ExternalLinkIcon />}
            >
              GitHub releases
              <span className="sr-only"> (opens GitHub)</span>
            </Button>
          </>
        }
      />

      <FilterChips label="Area" chips={chips} value={area} onChange={pickArea} />

      {releases.length === 0 ? (
        <div className="border-border border-t pt-10">
          <EmptyState
            title="No releases yet."
            description="The first public release will be listed here. Follow the RSS feed to hear about it."
          />
        </div>
      ) : (
        <div className="flex flex-col">
          <p className="sr-only" aria-live="polite">
            {matching.length === 1 ? "1 release" : `${matching.length} releases`}
          </p>
          {shown.map((release) => (
            <ReleaseSection key={release.version} release={release} />
          ))}
          {matching.length > count ? (
            <div className="flex justify-center border-border border-t pt-8">
              <Button variant="outline" onClick={() => setCount(count + releasesPerPage)}>
                Show older releases
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
