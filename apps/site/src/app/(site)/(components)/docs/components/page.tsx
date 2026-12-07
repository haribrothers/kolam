import type { Metadata } from "next";
import Link from "next/link";
import { ComponentIndex } from "@/components/components-docs/component-index";
import { proseLink } from "@/components/site/styles";
import { componentPages } from "@/lib/components/catalog";
import { coverageUrl } from "@/lib/components/coverage";
import { indexEntries, visibleChips } from "@/lib/components/index-model";

const intro =
  "Accessible building blocks, from a label to a Gantt chart. Add any of them with npx kolamui add <name>.";

export const metadata: Metadata = { title: "Components", description: intro };

/** Every published component with a live preview, filtered by category, name or keyword. */
export default function ComponentIndexPage() {
  const entries = indexEntries(componentPages());
  return (
    <main className="mx-auto flex w-full max-w-page flex-col px-4 py-10 lg:px-6 lg:py-14">
      <ComponentIndex
        heading={
          <header className="flex min-w-0 flex-col gap-3 sm:flex-1">
            <h1 className="font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
              Components
            </h1>
            <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed">
              Accessible building blocks, from a label to a Gantt chart. Add any of them with{" "}
              <code className="font-mono text-[0.875em] text-foreground">
                npx kolamui add &lt;name&gt;
              </code>
              .
            </p>
          </header>
        }
        entries={entries}
        chips={visibleChips(entries)}
      />
      <p className="mt-10 text-muted-foreground text-sm">
        Coming from shadcn/ui?{" "}
        <Link href={coverageUrl} className={proseLink}>
          See the Kolam item for each of its components
        </Link>
        .
      </p>
    </main>
  );
}
