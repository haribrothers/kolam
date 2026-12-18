import { isPhaseFlagOn } from "@internal/config/flags";
import { Badge } from "@internal/ui/components/badge";
import { focusRing } from "@internal/ui/system/control";
import type { TOCItemType } from "fumadocs-core/toc";
import Link from "next/link";
import { ComponentMenu } from "@/components/components-docs/component-menu";
import { Section } from "@/components/components-docs/component-page";
import { PropsTable } from "@/components/components-docs/props-table";
import { CodeBlock } from "@/components/docs/code-block";
import { PageHeader } from "@/components/docs/page-header";
import { Toc, TocProvider } from "@/components/docs/toc";
import { phaseContext, siteUrl } from "@/lib/build";
import { type ComponentPageData, effectPages, libraryNavGroups } from "@/lib/components/catalog";
import { playgroundThemes } from "@/lib/components/preview-options";
import { effectTags, relatedEffects } from "@/lib/effect-page";
import { effectCodeSource } from "@/lib/effect-samples";
import { libraryFamilyLabel, libraryItemUrl, libraryPageOf } from "@/lib/motion-library";
import type { Release } from "@/lib/release";
import { source } from "@/lib/source";
import { EffectNav } from "./effect-nav";
import { EffectPlayground } from "./effect-playground";

const sections = [
  { id: "playground", title: "Playground" },
  { id: "installation", title: "Installation" },
  { id: "reduced-motion", title: "Reduced motion" },
  { id: "props", title: "Props" },
  { id: "accessibility", title: "Accessibility" },
  { id: "related", title: "Related" },
] as const;

const noControls: NonNullable<ComponentPageData["controls"]> = [];
const noPresets: NonNullable<ComponentPageData["presets"]> = [];

const releaseOf = (status: ComponentPageData["status"]): Release =>
  status === "internal" || status === "preview" ? status : "stable";

const toc: TOCItemType[] = sections.map((section) => ({
  title: section.title,
  url: `#${section.id}`,
  depth: 2,
}));

/** An item's playground, with what its page knows about it. */
export function EffectPagePlayground({ page }: { page: ComponentPageData }) {
  return (
    <EffectPlayground
      name={page.name}
      title={page.title}
      background={libraryPageOf(page.family).id === "backgrounds"}
      path={libraryItemUrl(page.name, page.family)}
      controls={page.controls ?? noControls}
      presets={page.presets ?? noPresets}
      reducedMotion={page.reducedMotion ?? ""}
      code={effectCodeSource(page.name, page.props)}
      siteUrl={siteUrl}
      themes={playgroundThemes}
    />
  );
}

/**
 * An effect's, background's or interaction's page: its playground, then installation, its
 * reduced-motion form, props, accessibility and related items. The menu beside it lists its
 * section's items by family.
 */
export function EffectDocPage({ page }: { page: ComponentPageData }) {
  const tree = source.getPageTree();
  const releases = Object.fromEntries(
    source.getPages().map((docsPage) => [docsPage.url, docsPage.data.release]),
  );
  const section = libraryPageOf(page.family);
  const family = libraryFamilyLabel(page);
  const groups = libraryNavGroups(section.id);
  const nav = { section: section.id, groups, current: page.name };
  const tags = effectTags(page, isPhaseFlagOn("pricing", phaseContext));
  const related = relatedEffects(page, effectPages());
  const command = `npx kolamui add ${page.name}`;

  return (
    <div className="mx-auto flex w-full max-w-360 flex-1">
      <div className="hidden w-docs-nav-width shrink-0 border-border border-e lg:block">
        <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-8">
          <EffectNav {...nav} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border border-b px-4 py-3 lg:hidden">
          <ComponentMenu nav={nav} tree={tree} releases={releases} />
        </div>
        <TocProvider toc={toc}>
          <div className="flex justify-center gap-12 px-4 py-8 sm:px-8 lg:py-12 xl:px-12">
            <main className="flex w-full min-w-0 max-w-3xl flex-col" data-effect-page={page.name}>
              <PageHeader
                breadcrumb={[
                  { label: section.title, href: section.href },
                  ...(family ? [{ label: family }] : []),
                ]}
                title={page.title}
                description={page.summary}
                release={releaseOf(page.status)}
                actions={
                  <ul aria-label="Tags" className="flex flex-wrap gap-2" data-testid="effect-tags">
                    {tags.map((tag) => (
                      <li key={tag}>
                        <Badge variant="outline">{tag}</Badge>
                      </li>
                    ))}
                  </ul>
                }
              />

              <section
                id="playground"
                aria-labelledby="playground-heading"
                className="mt-8 scroll-mt-22"
              >
                <h2 id="playground-heading" className="sr-only">
                  Playground
                </h2>
                <EffectPagePlayground page={page} />
              </section>

              <Section id="installation" title="Installation">
                <CodeBlock code={`$ ${command}`} variant="terminal" data-install="" />
                <p className="text-muted-foreground text-sm">{page.installNote}</p>
              </Section>

              <Section id="reduced-motion" title="Reduced motion">
                <p className="text-foreground leading-relaxed">{page.reducedMotion}</p>
              </Section>

              <Section id="props" title="Props">
                <PropsTable page={page} />
              </Section>

              <Section id="accessibility" title="Accessibility">
                <ul className="flex list-disc flex-col gap-2 ps-6 text-foreground">
                  {page.accessibility.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </Section>

              <Section id="related" title="Related">
                <ul className="grid gap-3 sm:grid-cols-3" data-testid="related-effects">
                  {related.map((other) => (
                    <li key={other.name} className="flex">
                      <Link
                        href={libraryItemUrl(other.name, other.family)}
                        prefetch={false}
                        className={`flex w-full flex-col gap-1 rounded-card border border-border bg-surface p-4 transition-colors duration-(--duration-fast) ease-standard hover:border-input ${focusRing}`}
                      >
                        <span className="font-medium text-foreground">{other.title}</span>
                        <span className="text-muted-foreground text-sm">{other.summary}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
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
