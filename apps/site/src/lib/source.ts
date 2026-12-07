import { loader, type Source } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { applyMdxPreset } from "fumadocs-mdx/config";
import { defineCollections, defineDocs } from "fumadocs-mdx/macro";
import { phaseContext, siteEnvironment } from "./build.ts";
import { releaseSchema } from "./changelog.ts";
import { isPageBuilt, parsePhase, releases } from "./release.ts";
import { remarkGenerated } from "./remark-generated.ts";
import { z } from "./zod.ts";

/**
 * The site's content collections: docs pages (content/docs), legal pages (content/legal) and
 * releases (content/changelog).
 * Code blocks are styled with the code tokens, so no syntax theme is compiled into the pages.
 */

const docsPageSchema = pageSchema.extend({
  release: z.enum(releases).default("stable"),
  /** The phase that ships the page; production leaves it out until then. */
  phase: z.number().int().min(0).max(12).optional(),
  /** A wider content column, for pages with examples side by side. The outline stays. */
  wide: z.boolean().default(false),
});

const legalPageSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  /** When the text last changed, as YYYY-MM-DD, or a placeholder until it is written. */
  updated: z
    .union([z.string(), z.date()])
    .transform((value) => (typeof value === "string" ? value : value.toISOString().slice(0, 10))),
});

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: docsPageSchema,
    mdxOptions: applyMdxPreset({
      rehypeCodeOptions: false,
      // Generated sections are expanded first, so their headings reach the outline.
      remarkPlugins: (plugins) => [remarkGenerated, ...plugins],
    }),
    // Each page's Markdown, for /docs/<slug>.md, llms-full.txt and "Copy page as Markdown". MDX
    // components render their own Markdown form (components/docs/markdown-components.tsx).
    postprocess: { includeProcessedMarkdown: { output: "function", headingIds: false } },
  },
});

export const legal = defineCollections({
  type: "doc",
  dir: "content/legal",
  schema: legalPageSchema,
  mdxOptions: applyMdxPreset({ rehypeCodeOptions: false }),
});

/** One file per release; everything the changelog shows is in its frontmatter. */
export const changelog = defineCollections({
  type: "doc",
  dir: "content/changelog",
  files: ["*.mdx"],
  schema: releaseSchema,
  mdxOptions: applyMdxPreset({ rehypeCodeOptions: false }),
});

/** Leaves out the pages this build doesn't publish, so nothing links to or lists them. */
function publishedOnly<T extends Source>(source: T): T {
  return {
    ...source,
    files: source.files.filter((file) => {
      if (file.type !== "page") return true;
      const data = file.data as { release?: (typeof releases)[number]; phase?: number };
      return isPageBuilt(
        { release: data.release ?? "stable", phase: parsePhase(data.phase) },
        siteEnvironment,
        phaseContext,
      );
    }),
  };
}

export const source = loader({
  baseUrl: "/docs",
  source: publishedOnly(docs.toFumadocsSource()),
});

export type DocsPage = NonNullable<ReturnType<typeof source.getPage>>;
