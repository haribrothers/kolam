import { Alert } from "@internal/ui/components/alert";
import { Badge } from "@internal/ui/components/badge";
import { Breadcrumb, type BreadcrumbItem } from "@internal/ui/components/breadcrumb";
import { touchTarget } from "@internal/ui/system/control";
import Link from "next/link";
import type { ReactNode } from "react";
import { proseLink } from "@/components/site/styles";
import type { Release } from "@/lib/release";

export interface PageHeaderProps {
  breadcrumb: BreadcrumbItem[];
  title: string;
  description?: string | undefined;
  release: Release;
  /** Buttons under the lead, such as "Copy page as Markdown". */
  actions?: ReactNode;
}

/**
 * The top of a docs page: breadcrumb, title and lead. A preview page also gets the Preview badge
 * by its title and a banner saying its API may change.
 */
export function PageHeader({ breadcrumb, title, description, release, actions }: PageHeaderProps) {
  const preview = release === "preview";
  return (
    <header className="flex flex-col">
      <Breadcrumb items={breadcrumb} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
          {title}
        </h1>
        {preview ? <Badge variant="outline">Preview</Badge> : null}
      </div>
      {preview ? (
        <Alert
          variant="info"
          className="mt-4"
          action={
            <Link href="/changelog" className={`relative ${proseLink} ${touchTarget}`}>
              Changelog
            </Link>
          }
        >
          This is a preview. Its API may change before it's stable.
        </Alert>
      ) : null}
      {description ? (
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{description}</p>
      ) : null}
      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
