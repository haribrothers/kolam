import { formatDate, type PostInfo } from "./post";

/** "Design systems · Nov 24, 2026 · 9 min read". */
export function PostLine({ post }: { post: PostInfo }) {
  return (
    <p className="flex flex-wrap gap-x-2 text-muted-foreground text-sm">
      <span className="font-medium text-accent-text">{post.tags[0]}</span>
      <span aria-hidden="true">·</span>
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span dir="auto">{post.readingTime} min read</span>
    </p>
  );
}
