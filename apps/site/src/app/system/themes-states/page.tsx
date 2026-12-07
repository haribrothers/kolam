import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThemesGallery } from "@/components/site-pages/themes-gallery";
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
 * themes shown as pictures, and one free theme marked as a preview.
 */
export default function ThemesStatesPage() {
  if (siteEnvironment === "production") notFound();
  const records = readRegistryThemes().map((theme) =>
    theme.name === "turmeric" ? { ...theme, status: "preview" as const } : theme,
  );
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
    <main className="mx-auto flex min-h-dvh w-full max-w-page flex-col bg-background px-4 py-10 lg:px-6 lg:py-14">
      <ThemesGallery
        themes={themes}
        chips={themeChips(themes, everythingShipped)}
        studio
        samplesCss={themeSamplesCss(records)}
      />
    </main>
  );
}
