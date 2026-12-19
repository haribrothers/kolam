import { componentNames } from "@internal/ui/names";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { galleryBlocks } from "@/lib/blocks";
import { componentPage } from "@/lib/components/catalog";
import { previewThemes, scopedPreviewThemes } from "@/lib/components/preview-options";
import { previewLooks, propParamPrefix } from "@/lib/components/preview-settings";
import { readRegistryItems } from "@/lib/generated-data";
import { BlockPage } from "./block-page";
import { PreviewFrame } from "./preview-frame";

const modes = ["light", "dark"] as const;
const primitives = ["base-ui", "radix"] as const;
const directions = ["ltr", "rtl"] as const;
const views = ["demo", "example", "single", "states"] as const;
const themeIds = previewThemes.map((theme) => theme.id);

type Search = Record<string, string | string[] | undefined>;

function pick<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

// Themes that kolam.css doesn't carry come in as scoped blocks, as `kolam theme add --scoped`
// writes them, so the preview picks its theme with data-theme alone. Every free theme comes in up
// front, since the page switches themes in place by message, without going back to the server.
const scopedCss = scopedPreviewThemes.map((id) => generateScopedThemeBlock(tokens, id)).join("\n");
const otherThemes = themeIds.filter((id) => id !== "kolam");

export function generateStaticParams() {
  return componentNames.map((item) => ({ item }));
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
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ item: string }>;
  searchParams: Promise<Search>;
}) {
  const { item } = await params;
  const search = await searchParams;
  const chosen = pick(search.theme, themeIds, "kolam");
  const theme = chosen === "kolam" ? undefined : chosen;
  const mode = theme === "high-contrast" ? "light" : pick(search.mode, modes, "light");
  if (!(componentNames as readonly string[]).includes(item)) {
    const block = galleryBlocks(await readRegistryItems()).find((entry) => entry.name === item);
    if (!block) notFound();
    return (
      <>
        <style>{scopedCss}</style>
        <BlockPage
          item={item}
          title={block.title}
          mode={mode}
          theme={theme}
          dir={block.rtl ? pick(search.dir, directions, "ltr") : "ltr"}
          sidebarOpen={(await cookies()).get("kolam-sidebar-state")?.value !== "collapsed"}
        />
      </>
    );
  }
  const example = typeof search.example === "string" ? search.example : undefined;
  // The props travel as strings; the frame keeps the ones the Props tab has a control for.
  const props = Object.fromEntries(
    Object.entries(search).filter(
      (entry): entry is [string, string] =>
        entry[0].startsWith(propParamPrefix) && typeof entry[1] === "string",
    ),
  );
  // Props with no view set show the one instance they apply to, as the Props tab does.
  const view = pick(search.view, views, Object.keys(props).length > 0 ? "single" : "demo");
  // The component's typed props, which the Props tab's generated controls come from.
  const docs = componentPage(item);
  return (
    <>
      <style>{scopedCss}</style>
      <PreviewFrame
        item={item}
        mode={mode}
        theme={theme}
        themes={otherThemes}
        primitives={pick(search.primitives, primitives, "base-ui")}
        view={view === "example" ? "demo" : view}
        example={example}
        look={pick(search.look, previewLooks, "flat")}
        props={props}
        typedProps={docs?.props}
      />
    </>
  );
}
