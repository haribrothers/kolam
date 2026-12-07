import type { Metadata } from "next";
import { ThemesGallery } from "@/components/site-pages/themes-gallery";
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
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <ThemesGallery
        themes={themes}
        chips={themeChips(themes, phaseContext)}
        studio={showsStudioActions(phaseContext)}
        samplesCss={themeSamplesCss(records)}
      />
    </main>
  );
}
