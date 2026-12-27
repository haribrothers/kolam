import mdx from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";

/**
 * The Vite plugin that turns the posts in `content/posts/` into components, with their front matter
 * as an export beside them. It goes in `plugins` in `vite.config.ts`.
 */
export default function mdxPosts() {
  return {
    // Before React's own plugin, which reads what this makes.
    enforce: "pre" as const,
    ...mdx({ remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter] }),
  };
}
