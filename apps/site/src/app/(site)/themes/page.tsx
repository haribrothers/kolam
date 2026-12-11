import type { Metadata } from "next";
import { pageHeadings } from "@/components/site-pages/page-headings";
import { SitePage } from "@/components/site-pages/site-page";
import { ThemesActions, ThemesGallery } from "@/components/site-pages/themes-gallery";
import { phaseContext } from "@/lib/build";
import { themesGallery } from "@/lib/site-pages";
import { showsStudioActions, themeChips, themeSamplesCss } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Themes",
  description:
    "Ready-made themes with light and dark modes. Add one with the CLI, or open it in Studio and make it yours.",
};

/** Every theme the served registry lists, each drawn in its own colours. */
export default async function ThemesPage() {
  const { themes, records } = await themesGallery();
  const studio = showsStudioActions(phaseContext);
  return (
    <SitePage
      {...pageHeadings.themes}
      actions={<ThemesActions studio={studio} />}
      current="/themes"
    >
      <ThemesGallery
        themes={themes}
        chips={themeChips(themes, phaseContext)}
        studio={studio}
        samplesCss={themeSamplesCss(records)}
      />
    </SitePage>
  );
}
