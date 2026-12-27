import type { ComponentType } from "react";
import { newestFirst, type PostInfo, readPostInfo } from "../../shared/post";

interface PostFile {
  default: ComponentType;
  frontmatter?: Record<string, unknown>;
}

export interface Post extends PostInfo {
  /** What the file says under its front matter. */
  Content: ComponentType;
}

// The plugin in `mdx-posts.ts` makes a component of each file when the site is built.
const files = import.meta.glob<PostFile>("../../content/posts/*.mdx", { eager: true });

/** Every post in `content/posts/`, the newest first. */
export const posts: Post[] = newestFirst(
  Object.entries(files).map(([file, { default: Content, frontmatter = {} }]) => {
    const slug = file.slice(file.lastIndexOf("/") + 1, -".mdx".length);
    return { ...readPostInfo(slug, frontmatter), Content };
  }),
);
