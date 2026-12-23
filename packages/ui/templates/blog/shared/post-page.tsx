"use client";

import type { ReactNode } from "react";
import { Icon } from "../../../src/icon";
import { Typography } from "../../../src/typography";
import { useAddress } from "./blog-app";
import { CoverArt } from "./cover-art";
import type { PostInfo } from "./post";
import { PostLine } from "./post-line";
import { SideColumn } from "./side-column";
import { SiteFrame } from "./site-frame";

const linkStyles =
  "inline-flex items-center gap-1.5 rounded-badge font-medium text-accent-text text-sm no-underline underline-offset-4 outline-none hover:underline focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min";

/** A post at `/posts/[slug]`: its cover, its title and what its MDX file says. */
export function PostPage({
  post,
  next,
  children,
}: {
  post: PostInfo;
  /** The post that came out before this one, to read on. */
  next?: PostInfo;
  /** The post's own content. */
  children: ReactNode;
}) {
  const address = useAddress();
  return (
    <SiteFrame currentPath={`/posts/${post.slug}`}>
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,18.75rem)]">
        <article className="min-w-0">
          <CoverArt name={post.cover} className="aspect-[28/11]" />
          <div className="mt-6">
            <PostLine post={post} />
          </div>
          <h1 className="h1 mt-2.5 max-w-3xl text-balance max-md:text-[1.75rem]!">{post.title}</h1>
          <Typography
            variant="prose"
            className="mt-7 max-w-[64ch]! text-base! leading-[1.7]! [&_pre]:mt-5 [&_pre]:whitespace-pre-wrap [&_pre]:rounded-card [&_pre]:border [&_pre]:border-border [&_pre]:bg-code-surface [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-code-text [&_pre]:text-sm [&_h2]:text-[1.375rem]!"
          >
            {children}
          </Typography>
          <nav
            aria-label="More posts"
            className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-border border-t pt-5"
          >
            <a href={address("/")} className={linkStyles}>
              <Icon name="arrow-left" size="sm" />
              All writing
            </a>
            {next ? (
              <a href={address(`/posts/${next.slug}`)} className={linkStyles}>
                <span>
                  <span className="text-muted-foreground">Next: </span>
                  {next.title}
                </span>
                <Icon name="arrow-right" size="sm" className="shrink-0" />
              </a>
            ) : null}
          </nav>
        </article>
        <SideColumn />
      </div>
    </SiteFrame>
  );
}
