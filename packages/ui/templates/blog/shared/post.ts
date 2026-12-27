import { type CoverName, coverNames } from "./covers";

/** What a post says about itself, in the front matter at the top of its MDX file. */
export interface PostInfo {
  /** The end of its address: the name of its file. */
  slug: string;
  title: string;
  /** The day it came out, such as "2026-11-24". */
  date: string;
  /** Its topics. The first one shows beside it. */
  tags: string[];
  summary: string;
  /** Minutes. */
  readingTime: number;
  /** The kolam over the post. */
  cover: CoverName;
}

const isCover = (value: unknown): value is CoverName =>
  (coverNames as readonly unknown[]).includes(value);

/** Checks a file's front matter, so a missing title stops the build and not a reader. */
export function readPostInfo(slug: string, data: Record<string, unknown>): PostInfo {
  const { title, date, tags, summary, readingTime, cover } = data;
  const missing = (field: string) => new Error(`content/posts/${slug}.mdx needs ${field}.`);
  if (typeof title !== "string" || !title) throw missing("a title");
  // YAML reads an unquoted date as a moment in time.
  const day = date instanceof Date ? date.toISOString().slice(0, 10) : date;
  if (typeof day !== "string" || Number.isNaN(Date.parse(day)))
    throw missing('a date, such as "2026-11-24"');
  if (!Array.isArray(tags) || tags.length === 0 || !tags.every((tag) => typeof tag === "string"))
    throw missing("tags: a list with at least one");
  if (typeof summary !== "string" || !summary) throw missing("a summary");
  if (typeof readingTime !== "number") throw missing("a readingTime in minutes");
  return {
    slug,
    title,
    date: day,
    tags: tags as string[],
    summary,
    readingTime,
    cover: isCover(cover) ? cover : "lotus",
  };
}

/** The post that came out before one, to read on; the newest after the oldest. */
export function nextPost(posts: readonly PostInfo[], slug: string): PostInfo | undefined {
  if (posts.length < 2) return undefined;
  return posts[(posts.findIndex((post) => post.slug === slug) + 1) % posts.length];
}

/** Newest first. */
export const newestFirst = <Post extends PostInfo>(posts: readonly Post[]): Post[] =>
  [...posts].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

const day = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  // A day is the same day for every reader.
  timeZone: "UTC",
});

/** "Nov 24, 2026". */
export const formatDate = (date: string) => day.format(Date.parse(date));

/** The topics of some posts, the ones with the most posts first. */
export function tagsOf(posts: readonly PostInfo[]): string[] {
  const counts = new Map<string, number>();
  for (const tag of posts.flatMap((post) => post.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort(([, a], [, b]) => b - a).map(([tag]) => tag);
}
