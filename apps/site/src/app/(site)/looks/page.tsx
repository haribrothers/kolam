import { focusRing } from "@internal/ui/system/control";
import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LooksShowcase } from "@/components/looks/looks-showcase";
import { phaseContext, siteEnvironment } from "@/lib/build";
import { looksDocsUrl, showsLooksPage } from "@/lib/looks-page";
import { looksShowcaseData } from "@/lib/looks-showcase";
import { source } from "@/lib/source";

const description =
  "One set of components, five looks. A look changes borders, depth, surfaces, fields and press feedback; your theme, radius and density stay yours.";

export const metadata: Metadata = { title: "Looks", description };

/**
 * The looks showcase: one sample screen in every look, mode, background and popup, with the
 * look's tokens and the commands that set it. On staging, and on production once phase 3 ships.
 */
export default function LooksPage() {
  if (!showsLooksPage(siteEnvironment, phaseContext)) notFound();
  // The docs page ships on its own release; until it does, the showcase doesn't link to it.
  const docs = source.getPage(["looks"]) !== undefined;
  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-5.5 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-semibold text-3xl text-foreground tracking-tight">Looks</h1>
        <p className="max-w-190 text-base text-muted-foreground leading-normal">{description}</p>
        {docs ? (
          <Link
            href={looksDocsUrl}
            className={`self-start rounded-xs font-medium text-accent-text text-sm underline-offset-4 hover:underline ${focusRing}`}
          >
            Read the docs: setting a look, its tokens and Glass →
          </Link>
        ) : null}
      </header>
      <LooksShowcase data={looksShowcaseData(tokens)} />
    </main>
  );
}
