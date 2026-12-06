import { CopyButton } from "@internal/ui/components/copy-button";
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
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ComponentBadges } from "@/components/components-docs/component-badges";
import { ComponentMenu } from "@/components/components-docs/component-menu";
import { ComponentNav } from "@/components/components-docs/component-nav";
import { ComponentPreview } from "@/components/components-docs/component-preview";
import { ExampleProvider, ExamplesList } from "@/components/components-docs/examples";
import { PageHeader } from "@/components/docs/page-header";
import { Toc, TocProvider } from "@/components/docs/toc";
import {
  type ComponentPageData,
  categoryPages,
  componentPage,
  componentPageMarkdown,
  componentPages,
} from "@/lib/components/catalog";
import { previewThemes } from "@/lib/components/preview-options";
import { componentCategories } from "@/lib/registry-items";
import type { Release } from "@/lib/release";
import { source } from "@/lib/source";

interface ComponentPageProps {
  params: Promise<{ name: string }>;
}

// Every published component gets a page at build time; any other name is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return componentPages().map((page) => ({ name: page.name }));
}

export async function generateMetadata({ params }: ComponentPageProps): Promise<Metadata> {
  const page = componentPage((await params).name);
  if (!page) notFound();
  return {
    title: page.title,
    description: page.summary,
    keywords: [
      page.title,
      ...page.keywords,
      ...(page.category && componentCategories[page.category]
        ? [componentCategories[page.category] as string]
        : []),
    ],
  };
}

const sections = [
  { id: "installation", title: "Installation" },
  { id: "examples", title: "Examples" },
  { id: "props", title: "Props" },
  { id: "accessibility", title: "Accessibility" },
  { id: "changelog", title: "Changelog" },
] as const;

const toc: TOCItemType[] = sections.map((section) => ({
  title: section.title,
  url: `#${section.id}`,
  depth: 2,
}));

const releaseOf = (status: ComponentPageData["status"]): Release =>
  status === "internal" || status === "preview" ? status : "stable";

const statusNote: Record<ComponentPageData["status"], string> = {
  internal: "In development. Only the staging registry has it.",
  preview: "Preview. Its API may change before it's stable.",
  stable: "Stable.",
  deprecated: "Deprecated.",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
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

/** One component's page, generated from its item: install, examples, props, accessibility. */
export default async function ComponentDocPage({ params }: ComponentPageProps) {
  const page = componentPage((await params).name);
  if (!page) notFound();
  const tree = source.getPageTree();
  const releases: Record<string, Release> = Object.fromEntries(
    source.getPages().map((docsPage) => [docsPage.url, docsPage.data.release]),
  );
  const category = page.category ? componentCategories[page.category] : undefined;
  const nav = {
    category,
    items: categoryPages(page.category).map(({ name, title }) => ({ name, title })),
    current: page.name,
  };
  const command = `npx kolamui add ${page.name}`;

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
                breadcrumb={[
                  { label: "Components", href: "/docs/components" },
                  ...(category
                    ? [{ label: category, href: `/docs/components?category=${page.category}` }]
                    : []),
                ]}
                title={page.title}
                description={page.summary}
                release={releaseOf(page.status)}
              />
              <ComponentBadges
                radix={page.primitives.includes("radix")}
                adaptive={page.props.some((prop) => prop.name === "adaptive")}
                primitiveDocs={page.primitiveDocs}
              />
              <ExampleProvider examples={page.examples.map(({ slug, title }) => ({ slug, title }))}>
                <ComponentPreview
                  name={page.name}
                  title={page.title}
                  examples={page.examples}
                  themes={[...previewThemes]}
                  prompt={page.prompt}
                  markdown={componentPageMarkdown(page.name)}
                />

                <Section id="installation" title="Installation">
                  <div className="relative">
                    <pre
                      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
                      tabIndex={0}
                      className="overflow-x-auto whitespace-pre rounded-card bg-code-surface p-4 pe-14 font-mono text-code-text text-sm outline-none focus-visible:shadow-focus-ring"
                    >
                      <code>{command}</code>
                    </pre>
                    <div className="absolute end-3 top-1/2 -translate-y-1/2">
                      <CopyButton value={command} aria-label="Copy install command" />
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm">{page.installNote}</p>
                </Section>

                <Section id="examples" title="Examples">
                  <ExamplesList />
                </Section>
              </ExampleProvider>

              <Section id="props" title="Props">
                {page.props.length === 0 ? (
                  <p className="text-muted-foreground">
                    {page.title} takes no props of its own beyond{" "}
                    <code className={code}>children</code> and{" "}
                    <code className={code}>className</code>.
                  </p>
                ) : (
                  <>
                    <div className="hidden sm:block" data-testid="props-table">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Prop</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Default</TableHead>
                            <TableHead>Description</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {page.props.map((prop) => (
                            <TableRow key={prop.name}>
                              <TableCell className={`${code} text-foreground`}>
                                {prop.name}
                                {prop.required ? (
                                  <span className="sr-only"> (required)</span>
                                ) : null}
                                {prop.required ? (
                                  <span aria-hidden="true" className="text-danger-text">
                                    *
                                  </span>
                                ) : null}
                              </TableCell>
                              <TableCell className={`${code} text-muted-foreground`}>
                                {prop.type}
                              </TableCell>
                              <TableCell className={`${code} text-muted-foreground`}>
                                {prop.default ?? "—"}
                              </TableCell>
                              <TableCell>{prop.description ?? ""}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    <ul className="flex flex-col gap-3 sm:hidden" data-testid="props-cards">
                      {page.props.map((prop) => (
                        <li
                          key={prop.name}
                          className="flex flex-col gap-1 rounded-card border border-border p-3"
                        >
                          <span className={`${code} text-foreground`}>
                            {prop.name}
                            {prop.required ? " (required)" : ""}
                          </span>
                          <span className={`${code} break-words text-muted-foreground text-xs`}>
                            {prop.type} · default {prop.default ?? "—"}
                          </span>
                          {prop.description ? (
                            <span className="text-foreground text-sm">{prop.description}</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Section>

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
