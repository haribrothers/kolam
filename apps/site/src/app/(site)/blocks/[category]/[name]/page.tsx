import { Breadcrumb } from "@internal/ui/components/breadcrumb";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlockStage, DeviceToggle, PreviewOnly, ViewToggle } from "@/components/blocks/block-stage";
import { BlockStatusBadge } from "@/components/blocks/block-status";
import { BlockThemeProvider, BlockThemeSelect } from "@/components/blocks/block-theme";
import { CopyInstallButton } from "@/components/blocks/copy-install";
import { BuiltOnLine } from "@/components/site-pages/built-on";
import { SitePage } from "@/components/site-pages/site-page";
import { blockThemeCss, blockThemeOptions } from "@/lib/block-themes";
import { blockCategoryUrl, blocksPageUrl, galleryBlocks } from "@/lib/blocks";
import { blockLibraries, readRegistryItems } from "@/lib/generated-data";

interface BlockPageProps {
  params: Promise<{ category: string; name: string }>;
}

// Every gallery block of the served registry gets a page at build time; any other name is a 404.
export const dynamicParams = false;

const readBlocks = async () => galleryBlocks(await readRegistryItems());

export async function generateStaticParams() {
  return (await readBlocks()).map(({ category, name }) => ({ category, name }));
}

async function readBlock(params: BlockPageProps["params"]) {
  const { category, name } = await params;
  const block = (await readBlocks()).find(
    (entry) => entry.name === name && entry.category === category,
  );
  if (!block) notFound();
  return block;
}

export async function generateMetadata({ params }: BlockPageProps): Promise<Metadata> {
  const block = await readBlock(params);
  return {
    title: block.title,
    description: `${block.summary} Install it with npx kolamui add ${block.name}.`,
  };
}

/**
 * One block, live at a desktop, tablet or phone width and in any free theme, or as its
 * files, with the command that installs it and the third-party libraries of the block and every
 * item it uses.
 */
export default async function BlockDetailPage({ params }: BlockPageProps) {
  const block = await readBlock(params);
  return (
    <BlockThemeProvider options={blockThemeOptions} css={blockThemeCss} darkMode={block.darkMode}>
      <SitePage
        wide
        title={block.title}
        lead={block.summary}
        breadcrumb={
          <Breadcrumb
            items={[
              { label: "Blocks", href: blocksPageUrl },
              { label: block.categoryLabel, href: blockCategoryUrl(block.category) },
              { label: block.name },
            ]}
          />
        }
        badge={block.status === "stable" ? undefined : <BlockStatusBadge status={block.status} />}
        actions={
          <>
            <ViewToggle />
            <PreviewOnly>
              <DeviceToggle />
              <BlockThemeSelect />
            </PreviewOnly>
            <CopyInstallButton name={block.name} />
          </>
        }
      >
        <BlockStage name={block.name} title={block.title} />
        <BuiltOnLine libraries={blockLibraries(block.name)} />
      </SitePage>
    </BlockThemeProvider>
  );
}
