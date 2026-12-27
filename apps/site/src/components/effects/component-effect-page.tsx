import { isPhaseFlagOn } from "@internal/config/flags";
import { Badge } from "@internal/ui/components/badge";
import type { TOCItemType } from "fumadocs-core/toc";
import { ComponentMenu } from "@/components/components-docs/component-menu";
import { Section } from "@/components/components-docs/component-page";
import { CodeBlock } from "@/components/docs/code-block";
import { PageHeader } from "@/components/docs/page-header";
import { Toc, TocProvider } from "@/components/docs/toc";
import { phaseContext, siteUrl } from "@/lib/build";
import {
  type ComponentEffectPage,
  codeParts,
  componentEffectSections,
  componentEffectsId,
  componentEffectTags,
} from "@/lib/component-effects";
import { libraryNavGroups } from "@/lib/components/catalog";
import { playgroundThemes } from "@/lib/components/preview-options";
import { libraryFamilyLabel, libraryItemUrl, libraryPageOf } from "@/lib/motion-library";
import type { Release } from "@/lib/release";
import { source } from "@/lib/source";
import { ComponentEffectPlayground } from "./component-effect-playgrounds";
import { EffectNav } from "./effect-nav";

const releaseOf = (status: ComponentEffectPage["status"]): Release =>
  status === "internal" || status === "preview" ? status : "stable";

const toc: TOCItemType[] = componentEffectSections.map((section) => ({
  title: section.title,
  url: `#${section.id}`,
  depth: 2,
}));

const title = Object.fromEntries(
  componentEffectSections.map((section) => [section.id, section.title]),
) as Record<(typeof componentEffectSections)[number]["id"], string>;

/** A sentence or two, with what is between backticks set as code. */
function Prose({ text }: { text: string }) {
  return (
    <>
      {codeParts(text).map((part, index) =>
        part.code ? (
          <code key={index} className="font-mono text-sm">
            {part.text}
          </code>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

/** A component effect's playground, with what its page knows about it. */
export function ComponentEffectPagePlayground({ page }: { page: ComponentEffectPage }) {
  return (
    <ComponentEffectPlayground
      name={page.name}
      path={libraryItemUrl(page.name, componentEffectsId)}
      reducedMotion={page.reducedMotion}
      code={page.usage}
      siteUrl={siteUrl}
      themes={playgroundThemes}
    />
  );
}

/**
 * A component effect's page: its playground with real components, then installation, how it
 * works, its reduced-motion form, browsers, how to write one and accessibility. It has no props:
 * an effect is passed to `ThemeProvider` whole. The menu beside it is Interactions' own.
 */
export function ComponentEffectDocPage({ page }: { page: ComponentEffectPage }) {
  const tree = source.getPageTree();
  const releases = Object.fromEntries(
    source.getPages().map((docsPage) => [docsPage.url, docsPage.data.release]),
  );
  const section = libraryPageOf(componentEffectsId);
  const groups = libraryNavGroups(section.id);
  const nav = { section: section.id, groups, current: page.name };
  const tags = componentEffectTags(page, isPhaseFlagOn("pricing", phaseContext));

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
            <main
              className="flex w-full min-w-0 max-w-3xl flex-col"
              data-effect-page={page.name}
              data-component-effect=""
            >
              <PageHeader
                breadcrumb={[
                  { label: section.title, href: section.href },
                  { label: libraryFamilyLabel({ family: componentEffectsId }) ?? "" },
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
                  {title.playground}
                </h2>
                <ComponentEffectPagePlayground page={page} />
              </section>

              <Section id="installation" title={title.installation}>
                <CodeBlock
                  code={`$ npx kolamui add ${page.name}`}
                  variant="terminal"
                  data-install=""
                />
                <p className="text-muted-foreground text-sm" data-testid="install-note">
                  <Prose text={page.installNote} />{" "}
                  <span className="text-foreground">
                    <Prose text={page.printedLine} />
                  </span>
                </p>
              </Section>

              <Section id="how-it-works" title={title["how-it-works"]}>
                {page.howItWorks.map((paragraph) => (
                  <p key={paragraph} className="text-foreground leading-relaxed">
                    <Prose text={paragraph} />
                  </p>
                ))}
              </Section>

              <Section id="reduced-motion" title={title["reduced-motion"]}>
                <p className="text-foreground leading-relaxed">
                  <Prose text={page.reducedMotion} />
                </p>
              </Section>

              <Section id="browsers" title={title.browsers}>
                <p className="text-foreground leading-relaxed">
                  <Prose text={page.browsers} />
                </p>
              </Section>

              <Section id="write-your-own" title={title["write-your-own"]}>
                <p className="text-foreground leading-relaxed">
                  <Prose text={page.own.lead} />
                </p>
                <CodeBlock code={page.own.code} language="ts" data-write-your-own="" />
                <p className="text-muted-foreground text-sm">
                  <Prose text={page.own.note} />
                </p>
              </Section>

              <Section id="accessibility" title={title.accessibility}>
                <ul className="flex list-disc flex-col gap-2 ps-6 text-foreground">
                  {page.accessibility.map((note) => (
                    <li key={note}>
                      <Prose text={note} />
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
