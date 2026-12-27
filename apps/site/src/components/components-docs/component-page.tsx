import { momentsNote, tokensNote } from "@internal/registry-build/component-markdown";
import type { BreadcrumbItem } from "@internal/ui/components/breadcrumb";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import type { TOCItemType } from "fumadocs-core/toc";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ComponentBadges } from "@/components/components-docs/component-badges";
import { ComponentMenu } from "@/components/components-docs/component-menu";
import { ComponentNav, type ComponentNavProps } from "@/components/components-docs/component-nav";
import { ComponentPreview } from "@/components/components-docs/component-preview";
import { ExampleProvider } from "@/components/components-docs/examples";
import { PropsTable } from "@/components/components-docs/props-table";
import { CodeBlock } from "@/components/docs/code-block";
import { PageHeader } from "@/components/docs/page-header";
import { Toc, TocProvider } from "@/components/docs/toc";
import { proseLink } from "@/components/site/styles";
import { BuiltOnLine } from "@/components/site-pages/built-on";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { type ComponentPageData, componentPageMarkdown } from "@/lib/components/catalog";
import { previewThemes } from "@/lib/components/preview-options";
import { isSectionShown } from "@/lib/motion-pages";
import type { Release } from "@/lib/release";
import { source } from "@/lib/source";

/** A component or effect page's title, lead and keywords; `group` is its category or family. */
export function componentPageMetadata(
  page: ComponentPageData,
  group: string | undefined,
): Metadata {
  return {
    title: page.title,
    description: page.summary,
    keywords: [page.title, ...page.keywords, ...(group ? [group] : [])],
  };
}

/**
 * The page's sections in order; "Motion moments" and "Tokens" only for a component that lists
 * its moments or its tokens.
 */
function tocOf(page: ComponentPageData): TOCItemType[] {
  const sections = [
    { id: "installation", title: "Installation" },
    { id: "props", title: "Props" },
    ...(page.moments?.length ? [{ id: "motion-moments", title: "Motion moments" }] : []),
    ...(page.tokens?.length ? [{ id: "tokens", title: "Tokens" }] : []),
    { id: "accessibility", title: "Accessibility" },
    { id: "changelog", title: "Changelog" },
  ];
  return sections.map((section) => ({ title: section.title, url: `#${section.id}`, depth: 2 }));
}

const releaseOf = (status: ComponentPageData["status"]): Release =>
  status === "internal" || status === "preview" ? status : "stable";

const statusNote: Record<ComponentPageData["status"], string> = {
  internal: "In development. Only the staging registry has it.",
  preview: "Preview. Its API may change before it's stable.",
  stable: "Stable.",
  deprecated: "Deprecated.",
};

/** One titled section of a component or effect page, linked from "On this page". */
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-12 flex flex-col gap-4">
      <h2 id={id} className="scroll-mt-22 font-semibold text-foreground text-xl tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

const code = "font-mono text-sm";

export interface ComponentPageProps {
  page: ComponentPageData;
  /** The path above the title: "Components" and the category. */
  breadcrumb: BreadcrumbItem[];
  /** The menu beside the page: the components. */
  nav: Omit<ComponentNavProps, "onNavigate">;
}

/** A component's preview, with what its page knows about it. */
function PagePreview({ page }: { page: ComponentPageData }) {
  return (
    <ComponentPreview
      name={page.name}
      title={page.title}
      examples={page.examples}
      themes={[...previewThemes]}
      prompt={page.prompt}
      markdown={componentPageMarkdown(page.name)}
      radix={page.primitives.includes("radix")}
      typedProps={page.props}
    />
  );
}

const exampleOptions = (page: ComponentPageData) =>
  page.examples.map(({ slug, title }) => ({ slug, title }));

/** A component's preview on a page of its own. */
export function ComponentPlayground({ page }: { page: ComponentPageData }) {
  return (
    <ExampleProvider examples={exampleOptions(page)}>
      <PagePreview page={page} />
    </ExampleProvider>
  );
}

/**
 * The template of every component page, generated from its item: the preview with
 * its example select, install, props, motion moments, accessibility.
 */
export function ComponentPage({ page, breadcrumb, nav }: ComponentPageProps) {
  const tree = source.getPageTree();
  const releases: Record<string, Release> = Object.fromEntries(
    source.getPages().map((docsPage) => [docsPage.url, docsPage.data.release]),
  );
  const command = `npx kolamui add ${page.name}`;
  const toc = tocOf(page);

  return (
    <div className="mx-auto flex w-full max-w-360 flex-1">
      <div className="hidden w-docs-nav-width shrink-0 border-border border-e lg:block">
        <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-8">
          <ComponentNav {...nav} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border border-b px-4 py-3 lg:hidden">
          <ComponentMenu nav={nav} tree={tree} releases={releases} />
        </div>
        <TocProvider toc={toc}>
          <div className="flex justify-center gap-12 px-4 py-8 sm:px-8 lg:py-12 xl:px-12">
            <main className="flex w-full min-w-0 max-w-3xl flex-col">
              <PageHeader
                breadcrumb={breadcrumb}
                title={page.title}
                description={page.summary}
                release={releaseOf(page.status)}
              />
              <ComponentBadges
                radix={page.primitives.includes("radix")}
                adaptive={page.props.some((prop) => prop.name === "adaptive")}
                primitiveDocs={page.primitiveDocs}
              />
              <ExampleProvider examples={exampleOptions(page)}>
                <PagePreview page={page} />
                {page.name === "avatar" &&
                isSectionShown("icons", siteEnvironment, phaseContext) ? (
                  // The generator is served from the same build as the icon pages, so the link
                  // shows exactly when /avatars does.
                  <p className="mt-3 text-sm">
                    <Link href="/avatars" className={proseLink} data-testid="avatar-generator-link">
                      Design avatars in the generator
                    </Link>
                  </p>
                ) : null}

                <Section id="installation" title="Installation">
                  <CodeBlock code={`$ ${command}`} variant="terminal" data-install="" />
                  <p className="text-muted-foreground text-sm">{page.installNote}</p>
                  <BuiltOnLine libraries={page.libraries} />
                </Section>
              </ExampleProvider>

              <Section id="props" title="Props">
                <PropsTable page={page} />
              </Section>

              {page.moments?.length ? (
                <Section id="motion-moments" title="Motion moments">
                  <p className="text-muted-foreground text-sm">{momentsNote(page.title)}</p>
                  <Table data-testid="moments-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Moment</TableHead>
                        <TableHead>Tokens</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {page.moments.map(({ moment, tokens }) => (
                        <TableRow key={moment}>
                          <TableCell>{moment}</TableCell>
                          <TableCell className="whitespace-normal">
                            {tokens.map((token, index) => (
                              <span key={token}>
                                {index > 0 ? ", " : null}
                                <code className={code}>{token}</code>
                              </span>
                            ))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Section>
              ) : null}

              {page.tokens?.length ? (
                <Section id="tokens" title="Tokens">
                  <p className="text-muted-foreground text-sm">{tokensNote(page.title)}</p>
                  <ul data-testid="tokens-list" className="flex flex-wrap gap-2">
                    {page.tokens.map((token) => (
                      <li key={token}>
                        <code className={code}>{token}</code>
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              <Section id="accessibility" title="Accessibility">
                <ul className="flex list-disc flex-col gap-2 ps-6 text-foreground">
                  {page.accessibility.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </Section>

              <Section id="changelog" title="Changelog">
                <ol className="flex flex-col gap-2">
                  <li className="flex flex-wrap items-baseline gap-2 text-sm">
                    <code className={`${code} text-foreground`}>{page.version}</code>
                    <span className="text-muted-foreground">{statusNote[page.status]}</span>
                  </li>
                </ol>
              </Section>
            </main>
            <div className="hidden w-56 shrink-0 lg:block">
              <div className="sticky top-28">
                <Toc toc={toc} />
              </div>
            </div>
          </div>
        </TocProvider>
      </div>
    </div>
  );
}
