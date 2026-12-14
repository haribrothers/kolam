import { Badge } from "@internal/ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import type { TOCItemType } from "fumadocs-core/toc";
import type { ReactNode } from "react";
import { ComponentMenu } from "@/components/components-docs/component-menu";
import { Section } from "@/components/components-docs/component-page";
import { CodeBlock } from "@/components/docs/code-block";
import { PageHeader } from "@/components/docs/page-header";
import { Toc, TocProvider } from "@/components/docs/toc";
import { siteUrl } from "@/lib/build";
import { previewThemes } from "@/lib/components/preview-options";
import {
  exitUsageJsx,
  type PresetNavGroup,
  type PresetPageData,
  presetCss,
  presetJsx,
} from "@/lib/preset-page";
import { source } from "@/lib/source";
import { PresetCard } from "./preset-gallery";
import { PresetNav } from "./preset-nav";
import { PresetPlayground } from "./preset-playground";

/** The page's sections after the playground, in order. */
export const presetPageSections = [
  { id: "playground", title: "Playground" },
  { id: "usage", title: "Usage" },
  { id: "reduced-motion", title: "Reduced motion" },
  { id: "timing", title: "Timing" },
  { id: "related-presets", title: "Related presets" },
] as const;

const toc: TOCItemType[] = presetPageSections.map((section) => ({
  title: section.title,
  url: `#${section.id}`,
  depth: 2,
}));

/** The Theme select's themes: the free built-in ones. High contrast is a mode of its own. */
const themes = previewThemes
  .filter((theme) => theme.id !== "high-contrast")
  .map(({ id, name }) => ({ id, name }));

const code = "font-mono text-sm";

/** Text with every `--token` set as code. */
function WithTokens({ text }: { text: string }): ReactNode {
  return text.split(/(--[\w-]+)/).map((part, index) =>
    part.startsWith("--") ? (
      <code key={index} className={code}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/**
 * A motion preset's page: its playground, then how to use it, its reduced-motion form, its timing
 * and related presets. The menu beside it lists the presets by group.
 */
export function PresetDocPage({
  page,
  groups,
}: {
  page: PresetPageData;
  groups: readonly PresetNavGroup[];
}) {
  const tree = source.getPageTree();
  const releases = Object.fromEntries(
    source.getPages().map((docsPage) => [docsPage.url, docsPage.data.release]),
  );
  const defaults = page.code.defaults;
  const usage = page.exit ? exitUsageJsx(page.code) : presetJsx(page.code, defaults, "card");

  return (
    <div className="mx-auto flex w-full max-w-360 flex-1">
      <div className="hidden w-docs-nav-width shrink-0 border-border border-e lg:block">
        <div className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto px-4 py-8">
          <PresetNav groups={groups} current={page.name} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-border border-b px-4 py-3 lg:hidden">
          <ComponentMenu
            nav={{ section: "motion", groups, current: page.name }}
            tree={tree}
            releases={releases}
          />
        </div>
        <TocProvider toc={toc}>
          <div className="flex justify-center gap-12 px-4 py-8 sm:px-8 lg:py-12 xl:px-12">
            <main className="flex w-full min-w-0 max-w-3xl flex-col" data-preset-page={page.name}>
              <PageHeader
                breadcrumb={[{ label: "Motion", href: "/motion" }, { label: page.groupTitle }]}
                title={page.name}
                description={page.lead}
                release="stable"
                actions={
                  <ul aria-label="Tags" className="flex flex-wrap gap-2" data-testid="preset-tags">
                    {page.tags.map((tag) => (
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
                <PresetPlayground page={page} siteUrl={siteUrl} themes={themes} />
              </section>

              <Section id="usage" title="Usage">
                <CodeBlock code="$ npx kolamui add motion" variant="terminal" data-install="" />
                <p className="text-muted-foreground text-sm">
                  Adds <code className={code}>components/motion.tsx</code> and installs{" "}
                  <code className={code}>@kolamui/motion</code>. Every preset comes with it.
                </p>
                <div className="flex flex-col gap-2" data-testid="preset-usage">
                  <CodeBlock code={usage} language="tsx" collapseAfter={false} />
                  <CodeBlock
                    code={presetCss(page.code, defaults, "card")}
                    language="css"
                    collapseAfter={false}
                  />
                </div>
              </Section>

              <Section id="reduced-motion" title="Reduced motion">
                <p className="text-foreground leading-relaxed" data-testid="preset-reduced">
                  <WithTokens text={page.reducedText} />
                </p>
              </Section>

              <Section id="timing" title="Timing">
                <Table data-testid="preset-timing">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Property</TableHead>
                      <TableHead>Default</TableHead>
                      <TableHead>Token</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {page.timing.map((row) => (
                      <TableRow key={row.property}>
                        <TableCell className="text-foreground">{row.property}</TableCell>
                        <TableCell className={`${code} text-foreground`}>{row.value}</TableCell>
                        <TableCell className={`${code} text-muted-foreground`}>
                          {row.token}
                        </TableCell>
                        <TableCell>
                          <WithTokens text={row.notes} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>

              <Section id="related-presets" title="Related presets">
                <ul className="grid gap-4 sm:grid-cols-3" data-testid="related-presets">
                  {page.related.map((preset) => (
                    <PresetCard key={preset.name} preset={preset} />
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
