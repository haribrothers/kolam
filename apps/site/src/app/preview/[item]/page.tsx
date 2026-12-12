import { componentNames } from "@internal/ui/names";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { notFound } from "next/navigation";
import { componentPage } from "@/lib/components/catalog";
import { generatedExampleControls } from "@/lib/components/generated-controls";
import { previewThemes, scopedPreviewThemes } from "@/lib/components/preview-options";
import { previewLooks, propParamPrefix } from "@/lib/components/preview-settings";
import { PreviewFrame } from "./preview-frame";

const modes = ["light", "dark"] as const;
const primitives = ["base-ui", "radix"] as const;
const views = ["demo", "states"] as const;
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
// writes them, so the preview picks its theme with data-theme alone.
const scopedCss: Readonly<Record<string, string>> = Object.fromEntries(
  scopedPreviewThemes.map((id) => [id, generateScopedThemeBlock(tokens, id)]),
);

export function generateStaticParams() {
  return componentNames.map((item) => ({ item }));
}

/**
 * Renders one component's demos for previews and accessibility checks:
 * `?mode=light|dark`, `?theme=<free theme id>` (high contrast is light only),
 * `?primitives=base-ui|radix`, `?look=<built-in look>` (flat when missing) and `?example=<name>`
 * for one of the docs page's extra examples. `?p.<prop>=<value>` sets a prop the example declares
 * in its `controls`, or, for a default example that declares none, a prop its generated controls
 * set; any other is ignored.
 * `?view=states` renders the component's states demo instead, for the cross-component checks.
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
  if (!(componentNames as readonly string[]).includes(item)) notFound();
  const chosen = pick(search.theme, themeIds, "kolam");
  const theme = chosen === "kolam" ? undefined : chosen;
  const example = typeof search.example === "string" ? search.example : undefined;
  // The example's props travel as strings; the frame keeps the ones its controls declare.
  const props = Object.fromEntries(
    Object.entries(search).filter(
      (entry): entry is [string, string] =>
        entry[0].startsWith(propParamPrefix) && typeof entry[1] === "string",
    ),
  );
  // The component's generated Props controls, for a default example that declares none.
  const docs = componentPage(item);
  const generated = docs ? generatedExampleControls(item, docs.props) : undefined;
  return (
    <>
      {theme && scopedCss[theme] ? <style>{scopedCss[theme]}</style> : null}
      <PreviewFrame
        item={item}
        mode={theme === "high-contrast" ? "light" : pick(search.mode, modes, "light")}
        theme={theme}
        primitives={pick(search.primitives, primitives, "base-ui")}
        view={pick(search.view, views, "demo")}
        example={example}
        look={pick(search.look, previewLooks, "flat")}
        props={props}
        generated={generated}
      />
    </>
  );
}
