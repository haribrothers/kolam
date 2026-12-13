import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartsGallery } from "@/components/charts-gallery/charts-gallery";
import { InlineCode } from "@/components/site-pages/page-heading";
import { SitePage } from "@/components/site-pages/site-page";
import { phaseContext, siteEnvironment } from "@/lib/build";
import {
  blockFileCode,
  chartDocsPath,
  chartExampleNames,
  chartSections,
} from "@/lib/chart-gallery";
import { showsDataPages } from "@/lib/data-pages";
import { blockLibraries, readRegistryItems, registryItemDocs } from "@/lib/generated-data";

export const metadata: Metadata = {
  title: "Charts",
  description:
    "Chart cards on Kolam’s chart tokens, sorted by type: area, bar, line, donut and pie, radar, radial and KPI. Each one is a registry item you can copy or add with npx kolamui add.",
};

/**
 * The chart examples, by type. Each card is a registry block, drawn from the same file `kolam add`
 * installs; its code comes from the block's Markdown, so the copied code is the installed code.
 */
export default async function ChartsPage() {
  if (!showsDataPages(siteEnvironment, phaseContext)) notFound();
  const items = new Map((await readRegistryItems()).map((item) => [item.name, item]));
  const examples = Object.fromEntries(
    chartExampleNames.map((name) => [
      name,
      {
        title: items.get(name)?.title ?? name,
        code: blockFileCode(registryItemDocs(name) ?? "", `${name}.tsx`) ?? "",
        libraries: blockLibraries(name),
      },
    ]),
  );
  return (
    <SitePage
      title="Charts"
      lead={
        <>
          Chart cards on Kolam’s chart tokens, sorted by type. Each one is a registry item: copy its
          code, or add it with <InlineCode>npx kolamui add chart-&lt;name&gt;</InlineCode>. Colours
          follow your theme in light and dark.
        </>
      }
      actions={
        <Button
          variant="outline"
          render={<Link href={chartDocsPath} />}
          startIcon={<Icon name="chart-bar" />}
        >
          Chart docs
        </Button>
      }
      current="/data/charts"
    >
      <ChartsGallery sections={chartSections} examples={examples} />
    </SitePage>
  );
}
