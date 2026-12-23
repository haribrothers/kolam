"use client";

import { useState } from "react";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "../../../src/item";
import { ToggleGroup, ToggleGroupItem } from "../../../src/toggle-group";
import { useAddress } from "./blog-app";
import { formatDate, type PostInfo, tagsOf } from "./post";

const all = "All";

/** The posts under the featured one, with a chip for each topic they have. */
export function PostList({ posts }: { posts: PostInfo[] }) {
  const [tag, setTag] = useState(all);
  const shown = tag === all ? posts : posts.filter((post) => post.tags.includes(tag));
  return (
    <section aria-labelledby="more-writing">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-border border-t pt-5">
        <h2 id="more-writing" className="font-semibold text-base">
          More writing
        </h2>
        <ToggleGroup
          type="single"
          required
          aria-label="Topic"
          value={tag}
          onValueChange={(next) => setTag(String(next))}
          className="flex-wrap gap-2! border-0! bg-transparent! p-0!"
        >
          {[all, ...tagsOf(posts)].map((name) => (
            <ToggleGroupItem
              key={name}
              value={name}
              className="rounded-full! border! border-input! px-3! aria-pressed:border-primary! aria-pressed:bg-primary! aria-pressed:text-primary-foreground!"
            >
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <p role="status" className="sr-only">
        {tag === all ? "" : `${shown.length} ${shown.length === 1 ? "post" : "posts"} on ${tag}`}
      </p>
      <ItemGroup className="mt-4 gap-0!">
        {shown.map((post) => (
          <PostRow key={post.slug} post={post} />
        ))}
      </ItemGroup>
    </section>
  );
}

/** One post. The whole row is its link; on a phone its parts stand under each other. */
function PostRow({ post }: { post: PostInfo }) {
  const address = useAddress();
  return (
    <Item
      className="-mx-3! w-auto! border-0! bg-transparent! px-3! py-3.5!"
      render={
        <a
          href={address(`/posts/${post.slug}`)}
          className="items-baseline! gap-x-6! gap-y-1! max-sm:flex-col! max-sm:items-start!"
        />
      }
    >
      <time
        dateTime={post.date}
        className="w-25 shrink-0 whitespace-nowrap text-muted-foreground text-sm tabular-nums"
      >
        {formatDate(post.date)}
      </time>
      <ItemContent>
        <ItemTitle className="whitespace-normal text-pretty font-semibold text-base leading-6">
          {post.title}
        </ItemTitle>
        <ItemDescription className="mt-0.5 whitespace-normal text-pretty text-sm leading-relaxed">
          {post.summary}
        </ItemDescription>
      </ItemContent>
      <span className="shrink-0 whitespace-nowrap text-muted-foreground text-xs">
        {post.tags[0]} · {post.readingTime} min
      </span>
    </Item>
  );
}
