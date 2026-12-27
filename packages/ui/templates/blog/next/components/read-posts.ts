import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { evaluate } from "@mdx-js/mdx";
import type { ComponentType } from "react";
import { cache } from "react";
import * as runtime from "react/jsx-runtime";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { newestFirst, type PostInfo, readPostInfo } from "../../shared/post";

const folder = path.join(process.cwd(), "content/posts");

export interface Post extends PostInfo {
  /** What the file says under its front matter. */
  Content: ComponentType;
}

/**
 * Every post in `content/posts/`, the newest first. The pages are made when the site is built, so
 * the files are read then and no visitor waits for them. A post is code: keep the folder to files
 * you or your team wrote.
 */
export const readPosts = cache(async (): Promise<Post[]> => {
  const files = (await readdir(folder)).filter((file) => file.endsWith(".mdx"));
  const posts = await Promise.all(
    files.map(async (file) => {
      const { default: Content, frontmatter } = await evaluate(
        await readFile(path.join(folder, file), "utf8"),
        { ...runtime, remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter] },
      );
      const info = readPostInfo(
        file.slice(0, -".mdx".length),
        (frontmatter ?? {}) as Record<string, unknown>,
      );
      return { ...info, Content };
    }),
  );
  return newestFirst(posts);
});

/** The posts without their content, for the parts that run in the browser. */
export const readPostInfos = async (): Promise<PostInfo[]> =>
  (await readPosts()).map(({ Content: _content, ...info }) => info);
