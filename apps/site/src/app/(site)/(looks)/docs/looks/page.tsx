import { tokens } from "@kolamui/tokens";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/docs/page-header";
import { LooksShowcase } from "@/components/looks/looks-showcase";
import { showsLooksPage } from "@/lib/looks-page";
import { looksShowcaseData } from "@/lib/looks-showcase";

const description =
  "One set of components, five looks. A look changes borders, depth, surfaces, fields and press feedback; your theme, radius and density stay yours.";

export const metadata: Metadata = { title: "Looks", description };

/**
 * The looks showcase: one sample screen in every look, mode, background and popup, with the
 * look's tokens and the commands that set it.
 */
export default function LooksPage() {
  if (!showsLooksPage()) notFound();
  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
      <PageHeader
        breadcrumb={[
          { label: "Docs", href: "/docs" },
          { label: "Theming", href: "/docs/theming" },
          { label: "Looks" },
        ]}
        title="Looks"
        description={description}
        release="internal"
      />
      <LooksShowcase data={looksShowcaseData(tokens)} />
    </main>
  );
}
