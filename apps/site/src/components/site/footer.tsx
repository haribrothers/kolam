import Link from "next/link";
import type { FooterColumn, NavLink } from "@/lib/site-nav";
import { legalLinks } from "@/lib/site-nav";
import { ExternalLinkIcon } from "./icons";
import { chromeLink } from "./styles";

export interface FooterProps {
  columns: FooterColumn[];
  phoneLinks: NavLink[];
}

function FooterLink({ link }: { link: NavLink }) {
  if (link.external) {
    // Links to GitHub open in the same tab and say where they go.
    return (
      <a href={link.href} className={`gap-1 ${chromeLink}`}>
        {link.label}
        <ExternalLinkIcon className="size-3" />
        <span className="sr-only">(opens GitHub)</span>
      </a>
    );
  }
  if (/\.\w+$/.test(link.href)) {
    // A file such as llms.txt isn't a page, so there is nothing to load ahead of the click.
    return (
      <a href={link.href} className={chromeLink}>
        {link.label}
      </a>
    );
  }
  return (
    <Link href={link.href} className={chromeLink}>
      {link.label}
    </Link>
  );
}

function LegalRow() {
  return (
    <ul className="flex flex-wrap items-center gap-x-2 text-sm">
      {legalLinks.map((link, index) => (
        <li key={link.href} className="flex items-center gap-2">
          {index > 0 ? (
            <span aria-hidden="true" className="text-muted-foreground">
              ·
            </span>
          ) : null}
          <FooterLink link={link} />
        </li>
      ))}
    </ul>
  );
}

/** The one footer of every site page: every public page, then the legal links. */
export function Footer({ columns, phoneLinks }: FooterProps) {
  return (
    <footer className="border-border border-t">
      <div className="mx-auto max-w-page px-4 py-12 lg:px-6">
        <div className="hidden justify-between gap-12 md:flex">
          <div className="flex flex-col gap-2">
            <p className="font-semibold text-foreground">kolam</p>
            <p className="text-muted-foreground text-sm">
              Open source under the MIT licence. Built in the open on GitHub.
            </p>
          </div>
          <div className="flex gap-12 text-end">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title} className="flex flex-col gap-2">
                <p className="font-medium text-foreground text-sm">{column.title}</p>
                <ul className="flex flex-col items-end gap-2 text-sm">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <FooterLink link={link} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 md:hidden">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-x-4 text-sm">
              {phoneLinks.map((link) => (
                <li key={link.href}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </nav>
          <p className="text-muted-foreground text-sm">Open source under the MIT licence.</p>
        </div>

        <nav aria-label="Legal" className="mt-8 border-border border-t pt-6">
          <LegalRow />
        </nav>
      </div>
    </footer>
  );
}
