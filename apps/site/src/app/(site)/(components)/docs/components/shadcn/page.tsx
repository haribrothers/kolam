import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import coverage from "@internal/ui/shadcn-coverage.json";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/docs/page-header";
import { proseLink } from "@/components/site/styles";
import { siteEnvironment } from "@/lib/build";
import { componentPages } from "@/lib/components/catalog";
import {
  type CoverageEntry,
  coverageLead,
  coverageRows,
  onlyInKolam,
} from "@/lib/components/coverage";
import { componentUrl } from "@/lib/registry-items";

const entries = coverage as CoverageEntry[];
const title = "shadcn/ui coverage";

export function generateMetadata(): Metadata {
  const rows = coverageRows(entries, componentPages(), siteEnvironment);
  return { title, description: coverageLead(rows, entries.length) };
}

/** Each shadcn/ui component and its Kolam item, then the components only Kolam has. */
export default function ShadcnCoveragePage() {
  const pages = componentPages();
  const rows = coverageRows(entries, pages, siteEnvironment);
  const extras = onlyInKolam(entries, pages);
  return (
    <main className="mx-auto flex w-full max-w-prose flex-col px-4 py-10 lg:py-14">
      <PageHeader
        breadcrumb={[{ label: "Components", href: "/docs/components" }]}
        title={title}
        description={coverageLead(rows, entries.length)}
        release="stable"
      />
      <section aria-labelledby="mapping" className="mt-10 flex flex-col gap-4">
        <h2 id="mapping" className="font-semibold text-foreground text-xl tracking-tight">
          Component by component
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>shadcn/ui</TableHead>
              <TableHead>Kolam</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.shadcn}>
                <TableCell>{row.shadcn}</TableCell>
                <TableCell>
                  {row.title ? (
                    <Link href={componentUrl(row.kolam)} className={proseLink}>
                      {row.title}
                    </Link>
                  ) : (
                    <span className="font-mono text-sm">{row.kolam}</span>
                  )}
                  {row.title && row.renamed ? (
                    <span className="text-muted-foreground">
                      {" "}
                      · <code className="font-mono text-sm">{row.kolam}</code>
                    </span>
                  ) : null}
                  {row.plannedPhase ? (
                    <span className="text-muted-foreground"> · phase {row.plannedPhase}</span>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      {extras.length > 0 ? (
        <section aria-labelledby="only-in-kolam" className="mt-12 flex flex-col gap-4">
          <h2 id="only-in-kolam" className="font-semibold text-foreground text-xl tracking-tight">
            Only in Kolam
          </h2>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {extras.map((page) => (
              <li key={page.name}>
                <Link href={componentUrl(page.name)} className={proseLink}>
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
