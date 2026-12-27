"use client";

import { useAddress } from "./blog-app";
import { CoverArt } from "./cover-art";
import type { PostInfo } from "./post";
import { PostLine } from "./post-line";
import { PostList } from "./post-list";
import { SideColumn } from "./side-column";
import { author } from "./site";
import { SiteFrame } from "./site-frame";

/** The writing home at `/`: the newest post with its cover, and the others by topic. */
export function HomePage({ posts }: { posts: PostInfo[] }) {
  const [featured, ...others] = posts;
  return (
    <SiteFrame currentPath="/">
      <h1 className="sr-only">Writing by {author.name}</h1>
      <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,18.75rem)]">
        <div className="flex min-w-0 flex-col gap-12">
          {featured ? <FeaturedPost post={featured} /> : <p>No posts yet.</p>}
          {others.length ? <PostList posts={others} /> : null}
        </div>
        <SideColumn />
      </div>
    </SiteFrame>
  );
}

/** The newest post. Its title is the link, and the link covers the picture and the intro too. */
function FeaturedPost({ post }: { post: PostInfo }) {
  const address = useAddress();
  return (
    <article className="group relative">
      <CoverArt name={post.cover} className="aspect-[28/11]" />
      <div className="mt-5">
        <PostLine post={post} />
      </div>
      <h2 className="h1 mt-2.5 text-balance max-md:text-[1.75rem]!">
        <a
          href={address(`/posts/${post.slug}`)}
          className="text-foreground no-underline decoration-from-font underline-offset-4 outline-none after:absolute after:-inset-2 after:rounded-card focus-visible:after:shadow-focus-ring group-hover:underline"
        >
          {post.title}
        </a>
      </h2>
      <p className="lead mt-3 text-pretty text-muted-foreground">{post.summary}</p>
    </article>
  );
}
