import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { ThemesActions, ThemesGallery } from "@/components/site-pages/themes-gallery";
import { siteEnvironment } from "@/lib/build";
import { readRegistryThemes } from "@/lib/generated-data";
import { galleryThemes, themeChips, themeSamplesCss } from "@/lib/themes";
import { sampleProThemes } from "@/lib/themes-sample";

export const metadata: Metadata = {
  title: "Themes gallery states · Kolam",
  robots: { index: false },
};

/** Every phase has shipped: paid themes, their chip and the Studio buttons all show. */
const everythingShipped = { shippedPhase: 12 } as const;

/**
 * Internal: the themes gallery as it looks once pricing and Studio are public, with sample paid
 * themes shown as pictures, one free theme marked as a preview and the rest stable.
 */
export default function ThemesStatesPage() {
  if (siteEnvironment === "production") notFound();
  const records = readRegistryThemes().map((theme) => ({
    ...theme,
    status: theme.name === "turmeric" ? ("preview" as const) : ("stable" as const),
  }));
  const themes = galleryThemes({
    themes: records,
    index: sampleProThemes(),
    descriptions: Object.fromEntries(
      tokens.themes.builtIn.map((theme) => [theme.id, theme.description ?? ""]),
    ),
    environment: siteEnvironment,
    phaseContext: everythingShipped,
  });
  return (
    <SitePage
      {...pageHeadings.themes}
      actions={<ThemesActions studio />}
      className="min-h-dvh bg-background"
    >
      <ThemesGallery
        themes={themes}
        chips={themeChips(themes, everythingShipped)}
        studio
        samplesCss={themeSamplesCss(records)}
      />
    </SitePage>
  );
}
