import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { ThemesShowcase } from "./themes-showcase";

type Search = Record<string, string | string[] | undefined>;

// Themes that kolam.css doesn't carry come in as scoped blocks, as `kolam theme add --scoped`
// writes them, so each tile picks its theme with data-theme alone.
const scopedCss = ["turmeric", "peacock", "indigo"]
  .map((id) => generateScopedThemeBlock(tokens, id))
  .join("\n");

/** The same theme demo in six themes: `?primitives=base-ui|radix`. */
export default async function ThemesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { primitives } = await searchParams;
  return (
    <>
      <style>{scopedCss}</style>
      <ThemesShowcase primitives={primitives === "radix" ? "radix" : "base-ui"} />
    </>
  );
}
