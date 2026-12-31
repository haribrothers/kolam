import { componentNames } from "@internal/ui/names";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { notFound } from "next/navigation";
import { galleryBlocks } from "@/lib/blocks";
import { componentPage } from "@/lib/components/catalog";
import { previewThemes, scopedPreviewThemes } from "@/lib/components/preview-options";
import { readRegistryItems } from "@/lib/generated-data";
import { BlockPreview, ComponentPreview } from "./preview-entry";

// Themes that kolam.css doesn't carry come in as scoped blocks, as `kolam theme add --scoped`
// writes them, so the preview picks its theme with data-theme alone. Every free theme comes in up
// front, since the page switches themes in place by message, without going back to the server.
const scopedCss = scopedPreviewThemes.map((id) => generateScopedThemeBlock(tokens, id)).join("\n");
const otherThemes = previewThemes.map((theme) => theme.id).filter((id) => id !== "kolam");

// Every preview is built ahead of time; any other name is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  const blocks = galleryBlocks(await readRegistryItems()).map((block) => block.name);
  return [...new Set([...componentNames, ...blocks])].map((item) => ({ item }));
}

/**
 * Renders one component's demos for previews and accessibility checks:
 * `?mode=light|dark`, `?theme=<free theme id>` (high contrast is light only),
 * `?primitives=base-ui|radix`, `?look=<built-in look>` (flat when missing) and `?example=<name>`
 * for one of the docs page's extra examples. `?view=single` renders the component's playground,
 * one instance, instead of the example, and `?p.<prop>=<value>` then sets a prop the Props tab
 * has a control for; any other is ignored, as is a value its control doesn't take: text is
 * plain, one line and length-capped, a number stays in its range, and an icon is a name from a
 * short list. Inside the docs page the frame loads once per example and primitives; theme, mode,
 * look, view and props then come by message and are checked the same way.
 * `?view=states` renders the component's states demo instead, for the cross-component checks.
 *
 * A gallery block of the served registry renders on its own, full width, for the gallery's frames:
 * `?mode=`, `?theme=` and `?dir=rtl` for a block that reads right to left.
 */
export default async function PreviewPage({ params }: { params: Promise<{ item: string }> }) {
  const { item } = await params;
  if (!(componentNames as readonly string[]).includes(item)) {
    const block = galleryBlocks(await readRegistryItems()).find((entry) => entry.name === item);
    if (!block) notFound();
    return (
      <>
        <style>{scopedCss}</style>
        <BlockPreview
          item={item}
          title={block.title}
          rtl={Boolean(block.rtl)}
          themes={otherThemes}
        />
      </>
    );
  }
  return (
    <>
      <style>{scopedCss}</style>
      {/* The component's typed props are what the Props tab's generated controls come from. */}
      <ComponentPreview item={item} themes={otherThemes} typedProps={componentPage(item)?.props} />
    </>
  );
}
